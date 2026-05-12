"""
Aurex AI Bot Runner
Called by the orchestrator to launch the Python trading bot for a given user.
Usage: python bot_runner.py <user_id>
"""
import os
import sys
import subprocess

BOT_DIR = r"C:\Projects\Aurex-AI"


def main() -> None:
    user_id = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("AUREX_USER_ID", "")
    if not user_id:
        print("ERROR: No user_id provided", file=sys.stderr)
        sys.exit(1)

    env = {**os.environ, "AUREX_USER_ID": user_id}

    print(f"[bot_runner] Starting bot for user {user_id} in {BOT_DIR}", flush=True)

    result = subprocess.run(
        [sys.executable, "-m", "aurex_ai.main"],
        cwd=BOT_DIR,
        env=env,
    )
    sys.exit(result.returncode)


if __name__ == "__main__":
    main()
