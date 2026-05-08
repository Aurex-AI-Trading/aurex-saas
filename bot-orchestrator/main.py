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
from fastapi import FastAPI, HTTPException, Depends, Header, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

# ── Configuration ────────────────────────────────────────────
SUPABASE_URL = os.environ["NEXT_PUBLIC_SUPABASE_URL"]
SUPABASE_SERVICE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
INTERNAL_SECRET = os.environ["BOT_ORCHESTRATOR_SECRET"]
BOT_SCRIPT_PATH = os.environ.get("BOT_SCRIPT_PATH", "bot_runner.py")
PYTHON_EXECUTABLE = os.environ.get("PYTHON_EXECUTABLE", sys.executable)

# ── Logging ──────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("orchestrator")

# ── Supabase client ──────────────────────────────────────────
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

# ── In-memory process registry ───────────────────────────────
# { user_id: { "process": subprocess.Popen, "started_at": float, "config": dict } }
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


# ── Helpers ───────────────────────────────────────────────────

def is_process_alive(pid: int) -> bool:
    """Check if a process is running by PID."""
    try:
        proc = psutil.Process(pid)
        return proc.is_running() and proc.status() != psutil.STATUS_ZOMBIE
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        return False


async def write_heartbeat(user_id: str, status: str = "running", error: str = None):
    """Update bot_instances heartbeat in Supabase."""
    try:
        update_data = {
            "last_heartbeat": datetime.now(timezone.utc).isoformat(),
            "status": status,
        }
        if error:
            update_data["error_message"] = error
        supabase.table("bot_instances").upsert(
            {"user_id": user_id, **update_data},
            on_conflict="user_id",
        ).execute()
    except Exception as e:
        logger.error(f"Failed to write heartbeat for {user_id}: {e}")


async def write_log(user_id: str, level: str, message: str, context: dict = None):
    """Write a log entry to bot_logs table."""
    try:
        supabase.table("bot_logs").insert({
            "user_id": user_id,
            "level": level,
            "message": message,
            "context": context or {},
        }).execute()
    except Exception as e:
        logger.error(f"Failed to write log for {user_id}: {e}")


# ── Background task: heartbeat monitor ───────────────────────

async def heartbeat_loop():
    """Periodically update heartbeats and clean up dead processes."""
    while True:
        await asyncio.sleep(30)
        dead_users = []

        for user_id, entry in list(bot_registry.items()):
            proc: subprocess.Popen = entry["process"]

            # Check if process died
            if proc.poll() is not None:
                logger.warning(f"Bot process for {user_id} has died (returncode={proc.returncode})")
                dead_users.append(user_id)
                await write_heartbeat(user_id, "error", f"Process exited with code {proc.returncode}")
                await write_log(user_id, "error", f"Bot process died unexpectedly (code {proc.returncode})")
            else:
                # Still running — update uptime
                uptime = int(time.time() - entry["started_at"])
                try:
                    supabase.table("bot_instances").update({
                        "last_heartbeat": datetime.now(timezone.utc).isoformat(),
                        "uptime_seconds": uptime,
                        "status": "running",
                    }).eq("user_id", user_id).execute()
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
    """Start a bot subprocess for the given user."""
    if user_id in bot_registry:
        proc = bot_registry[user_id]["process"]
        if proc.poll() is None:
            pid = proc.pid
            logger.info(f"Bot for {user_id} already running (PID {pid})")
            return {"status": "running", "pid": pid, "message": "Already running"}

    # Verify user exists in Supabase
    try:
        profile_res = supabase.table("profiles").select("id,status").eq("id", user_id).execute()
        if not profile_res.data:
            raise HTTPException(status_code=404, detail="User not found")
        if profile_res.data[0].get("status") == "suspended":
            raise HTTPException(status_code=403, detail="User account is suspended")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Profile check failed: {e}")

    # Prepare environment for bot process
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

        # Update Supabase
        supabase.table("bot_instances").upsert({
            "user_id": user_id,
            "status": "running",
            "pid": proc.pid,
            "started_at": datetime.now(timezone.utc).isoformat(),
            "config_snapshot": body.config or {},
            "error_message": None,
        }, on_conflict="user_id").execute()

        await write_log(user_id, "success", f"Bot started (PID {proc.pid})", {"pid": proc.pid})

        return {"status": "running", "pid": proc.pid}

    except Exception as e:
        logger.error(f"Failed to start bot for {user_id}: {e}")
        await write_log(user_id, "error", f"Failed to start bot: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start bot: {str(e)}")


@app.post("/bots/{user_id}/stop", dependencies=[Depends(verify_internal_secret)])
async def stop_bot(user_id: str):
    """Stop a running bot subprocess."""
    if user_id not in bot_registry:
        # Check if there's a stale PID in Supabase
        try:
            res = supabase.table("bot_instances").select("pid").eq("user_id", user_id).execute()
            if res.data and res.data[0].get("pid"):
                pid = res.data[0]["pid"]
                try:
                    os.kill(pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
        except Exception:
            pass

        # Mark as stopped regardless
        supabase.table("bot_instances").update({
            "status": "stopped",
            "pid": None,
            "stopped_at": datetime.now(timezone.utc).isoformat(),
        }).eq("user_id", user_id).execute()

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

        supabase.table("bot_instances").update({
            "status": "stopped",
            "pid": None,
            "stopped_at": datetime.now(timezone.utc).isoformat(),
        }).eq("user_id", user_id).execute()

        await write_log(user_id, "info", "Bot stopped by orchestrator")

        return {"status": "stopped"}

    except Exception as e:
        logger.error(f"Error stopping bot for {user_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/bots/{user_id}/status", dependencies=[Depends(verify_internal_secret)])
async def bot_status(user_id: str):
    """Get current status of a user's bot."""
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

    # Fallback to Supabase state
    try:
        res = supabase.table("bot_instances").select("*").eq("user_id", user_id).execute()
        if res.data:
            return {
                "status": res.data[0].get("status", "stopped"),
                "pid": res.data[0].get("pid"),
                "uptime_seconds": res.data[0].get("uptime_seconds", 0),
                "last_heartbeat": res.data[0].get("last_heartbeat"),
            }
    except Exception:
        pass

    return {"status": "stopped", "pid": None}


@app.get("/bots/health", dependencies=[Depends(verify_internal_secret)])
async def all_bots_health():
    """List all running bot processes."""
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
    """
    Test an MT5 connection.
    In production this calls the actual MT5 bridge service.
    Returns connection status and account info.
    """
    # In production: call MT5 bridge API
    mt5_bridge_url = os.environ.get("MT5_BRIDGE_URL")
    if mt5_bridge_url:
        try:
            import httpx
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

    # Dev fallback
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
