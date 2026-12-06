#!/bin/sh
set -e

echo "Waiting for database to be reachable..."
python - <<'PY'
import os
import sys
import time
from sqlalchemy import create_engine, text

url = os.environ.get("DATABASE_URL")
if not url:
    print("ERROR: DATABASE_URL is not set", file=sys.stderr)
    sys.exit(1)

for attempt in range(1, 31):
    try:
        engine = create_engine(url, pool_pre_ping=True)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        engine.dispose()
        print("Database is reachable.")
        sys.exit(0)
    except Exception as exc:
        print(f"DB not ready (attempt {attempt}/30): {exc}")
        time.sleep(2)

print("ERROR: Timed out waiting for database.", file=sys.stderr)
sys.exit(1)
PY

echo "Running database migrations..."
alembic upgrade head

echo "Starting Uvicorn API server..."
exec uvicorn backend.wsgi:app --host 0.0.0.0 --port "${PORT:-8000}"
