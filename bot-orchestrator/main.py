"""
Aurex AI — Bot Orchestrator Service
FastAPI application that manages per-user bot subprocesses.

Run with:
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import os
import sys
import signal
import asyncio
import subprocess
import time
import logging
from typing import Dict, Optional, Any
from datetime import datetime, timezone

import psutil
import httpx
from fastapi import FastAPI, HTTPException, Depends, Header, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

# ── Configuration ────────────────────────────────────────────
SUPABASE_URL        = os.environ["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
SUPABASE_SERVICE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
INTERNAL_SECRET     = os.environ["BOT_ORCHESTRATOR_SECRET"]
BOT_SCRIPT_PATH     = os.environ.get("BOT_SCRIPT_PATH", "bot_runner.py")
PYTHON_EXECUTABLE   = os.environ.get("PYTHON_EXECUTABLE", sys.executable)

REST_BASE = f"{SUPABASE_URL}/rest/v1"
REST_HEADERS = {
    "apikey":        SUPABASE_SERVICE_KEY,
    "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
    "Content-Type":  "application/json",
    "Prefer":        "return=minimal",
}

# ── Logging ──────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("orchestrator")

# ── In-memory process registry ───────────────────────────────
bot_registry: Dict[str, Dict[str, Any]] = {}

app = FastAPI(
    title="Aurex AI Bot Orchestrator",
    version="1.0.0",
    docs_url="/docs",
    redoc_url=None,
)

# ── Auth dependency ───────────────────────────────────────────

async def verify_internal_secret(x_internal_secret: str = Header(...)):
    if x_internal_secret != INTERNAL_SECRET:
        raise HTTPException(status_code=401, detail="Invalid internal secret")
    return True


# ── Pydantic models ───────────────────────────────────────────

class StartBotRequest(BaseModel):
    config: Optional[Dict[str, Any]] = {}


class MT5TestRequest(BaseModel):
    account_number: str
    broker_server: str
    user_id: str


# ── Supabase helpers (httpx, no supabase-py) ─────────────────

async def _sb_get(table: str, params: dict) -> list:
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.get(f"{REST_BASE}/{table}", params=params, headers=REST_HEADERS)
        if r.status_code == 200:
            return r.json()
        return []


async def _sb_upsert(table: str, payload: dict, on_conflict: str) -> None:
    headers = {**REST_HEADERS, "Prefer": f"resolution=merge-duplicates,return=minimal"}
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.post(
            f"{REST_BASE}/{table}",
            json=payload,
            headers=headers,
            params={"on_conflict": on_conflict},
        )
        if r.status_code not in (200, 201, 204):
            logger.warning("[DB] upsert %s status=%d body=%s", table, r.status_code, r.text[:200])


async def _sb_patch(table: str, filters: dict, payload: dict) -> None:
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.patch(
            f"{REST_BASE}/{table}",
            json=payload,
            params=filters,
            headers=REST_HEADERS,
        )
        if r.status_code not in (200, 201, 204):
            logger.warning("[DB] patch %s status=%d body=%s", table, r.status_code, r.text[:200])


async def _sb_insert(table: str, payload: dict) -> None:
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.post(f"{REST_BASE}/{table}", json=payload, headers=REST_HEADERS)
        if r.status_code not in (200, 201, 204):
            logger.warning("[DB] insert %s status=%d body=%s", table, r.status_code, r.text[:200])


# ── Helpers ───────────────────────────────────────────────────

def is_process_alive(pid: int) -> bool:
    try:
        proc = psutil.Process(pid)
        return proc.is_running() and proc.status() != psutil.STATUS_ZOMBIE
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        return False


async def write_heartbeat(user_id: str, status: str = "running", error: str = None):
    try:
        payload = {
            "user_id": user_id,
            "last_heartbeat": datetime.now(timezone.utc).isoformat(),
            "status": status,
        }
        if error:
            payload["error_message"] = error
        await _sb_upsert("bot_instances", payload, "user_id")
    except Exception as e:
        logger.error(f"Failed to write heartbeat for {user_id}: {e}")


async def write_log(user_id: str, level: str, message: str, context: dict = None):
    try:
        await _sb_insert("bot_logs", {
            "user_id": user_id,
            "level": level,
            "message": message,
            "context": context or {},
        })
    except Exception as e:
        logger.error(f"Failed to write log for {user_id}: {e}")


# ── Background task: heartbeat monitor ───────────────────────

async def heartbeat_loop():
    while True:
        await asyncio.sleep(30)
        dead_users = []

        for user_id, entry in list(bot_registry.items()):
            proc: subprocess.Popen = entry["process"]

            if proc.poll() is not None:
                logger.warning(f"Bot process for {user_id} has died (returncode={proc.returncode})")
                dead_users.append(user_id)
                await write_heartbeat(user_id, "error", f"Process exited with code {proc.returncode}")
                await write_log(user_id, "error", f"Bot process died unexpectedly (code {proc.returncode})")
            else:
                uptime = int(time.time() - entry["started_at"])
                try:
                    await _sb_patch(
                        "bot_instances",
                        {"user_id": f"eq.{user_id}"},
                        {
                            "last_heartbeat": datetime.now(timezone.utc).isoformat(),
                            "uptime_seconds": uptime,
                            "status": "running",
                        },
                    )
                except Exception as e:
                    logger.error(f"Heartbeat update failed for {user_id}: {e}")

        for uid in dead_users:
            bot_registry.pop(uid, None)


@app.on_event("startup")
async def startup():
    asyncio.create_task(heartbeat_loop())
    logger.info("Aurex AI Bot Orchestrator started.")


# ── Routes ────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "bots_running": len(bot_registry),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/bots/{user_id}/start", dependencies=[Depends(verify_internal_secret)])
async def start_bot(user_id: str, body: StartBotRequest):
    if user_id in bot_registry:
        proc = bot_registry[user_id]["process"]
        if proc.poll() is None:
            pid = proc.pid
            logger.info(f"Bot for {user_id} already running (PID {pid})")
            return {"status": "running", "pid": pid, "message": "Already running"}

    # Verify user exists
    try:
        rows = await _sb_get("profiles", {"id": f"eq.{user_id}", "select": "id,status"})
        if not rows:
            raise HTTPException(status_code=404, detail="User not found")
        if rows[0].get("status") == "suspended":
            raise HTTPException(status_code=403, detail="User account is suspended")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Profile check failed: {e}")

    bot_env = {
        **os.environ,
        "AUREX_USER_ID": user_id,
        "AUREX_CONFIG": str(body.config or {}),
    }

    try:
        proc = subprocess.Popen(
            [PYTHON_EXECUTABLE, BOT_SCRIPT_PATH, user_id],
            env=bot_env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )

        bot_registry[user_id] = {
            "process": proc,
            "started_at": time.time(),
            "config": body.config or {},
        }

        logger.info(f"Started bot for user {user_id} (PID {proc.pid})")

        await _sb_upsert("bot_instances", {
            "user_id": user_id,
            "status": "running",
            "pid": proc.pid,
            "started_at": datetime.now(timezone.utc).isoformat(),
            "config_snapshot": body.config or {},
            "error_message": None,
        }, "user_id")

        await write_log(user_id, "success", f"Bot started (PID {proc.pid})", {"pid": proc.pid})

        return {"status": "running", "pid": proc.pid}

    except Exception as e:
        logger.error(f"Failed to start bot for {user_id}: {e}")
        await write_log(user_id, "error", f"Failed to start bot: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start bot: {str(e)}")


@app.post("/bots/{user_id}/stop", dependencies=[Depends(verify_internal_secret)])
async def stop_bot(user_id: str):
    if user_id not in bot_registry:
        try:
            rows = await _sb_get("bot_instances", {"user_id": f"eq.{user_id}", "select": "pid"})
            if rows and rows[0].get("pid"):
                pid = rows[0]["pid"]
                try:
                    os.kill(pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
        except Exception:
            pass

        await _sb_patch("bot_instances", {"user_id": f"eq.{user_id}"}, {
            "status": "stopped",
            "pid": None,
            "stopped_at": datetime.now(timezone.utc).isoformat(),
        })

        return {"status": "stopped", "message": "Bot was not tracked locally"}

    entry = bot_registry.pop(user_id)
    proc: subprocess.Popen = entry["process"]

    try:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()

        logger.info(f"Stopped bot for user {user_id}")

        await _sb_patch("bot_instances", {"user_id": f"eq.{user_id}"}, {
            "status": "stopped",
            "pid": None,
            "stopped_at": datetime.now(timezone.utc).isoformat(),
        })

        await write_log(user_id, "info", "Bot stopped by orchestrator")

        return {"status": "stopped"}

    except Exception as e:
        logger.error(f"Error stopping bot for {user_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/bots/{user_id}/status", dependencies=[Depends(verify_internal_secret)])
async def bot_status(user_id: str):
    if user_id in bot_registry:
        entry = bot_registry[user_id]
        proc: subprocess.Popen = entry["process"]

        if proc.poll() is None:
            uptime = int(time.time() - entry["started_at"])
            return {
                "status": "running",
                "pid": proc.pid,
                "uptime_seconds": uptime,
            }
        else:
            bot_registry.pop(user_id, None)

    try:
        rows = await _sb_get("bot_instances", {"user_id": f"eq.{user_id}", "select": "*"})
        if rows:
            return {
                "status": rows[0].get("status", "stopped"),
                "pid": rows[0].get("pid"),
                "uptime_seconds": rows[0].get("uptime_seconds", 0),
                "last_heartbeat": rows[0].get("last_heartbeat"),
            }
    except Exception:
        pass

    return {"status": "stopped", "pid": None}


@app.get("/bots/health", dependencies=[Depends(verify_internal_secret)])
async def all_bots_health():
    result = []
    for user_id, entry in bot_registry.items():
        proc: subprocess.Popen = entry["process"]
        alive = proc.poll() is None
        result.append({
            "user_id": user_id,
            "pid": proc.pid if alive else None,
            "status": "running" if alive else "dead",
            "uptime_seconds": int(time.time() - entry["started_at"]) if alive else 0,
        })
    return {"bots": result, "count": len(result)}


@app.post("/mt5/test", dependencies=[Depends(verify_internal_secret)])
async def test_mt5_connection(body: MT5TestRequest):
    mt5_bridge_url = os.environ.get("MT5_BRIDGE_URL")
    if mt5_bridge_url:
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.post(
                    f"{mt5_bridge_url}/connect",
                    json={
                        "account": body.account_number,
                        "server": body.broker_server,
                        "user_id": body.user_id,
                    },
                    headers={"X-Secret": os.environ.get("MT5_BRIDGE_SECRET", "")},
                )
                data = resp.json()
                return {
                    "connected": data.get("connected", False),
                    "balance": data.get("balance", 0),
                    "equity": data.get("equity", 0),
                    "leverage": data.get("leverage", 100),
                    "currency": data.get("currency", "ZAR"),
                }
        except Exception as e:
            logger.error(f"MT5 bridge error: {e}")

    return {
        "connected": False,
        "balance": 0,
        "equity": 0,
        "leverage": 100,
        "currency": "ZAR",
        "message": "MT5 bridge not configured",
    }


# ── Graceful shutdown ─────────────────────────────────────────

@app.on_event("shutdown")
async def shutdown():
    logger.info("Shutting down orchestrator — terminating all bots...")
    for user_id, entry in list(bot_registry.items()):
        proc: subprocess.Popen = entry["process"]
        try:
            proc.terminate()
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
        logger.info(f"Terminated bot for {user_id}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8000)),
        reload=os.environ.get("NODE_ENV") == "development",
        log_level="info",
    )
