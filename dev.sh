#!/usr/bin/env bash
# Run the four backends and frontend-ui locally, all with hot reload.
# Python services use their own venv and .env; frontend-ui uses node_modules and .env.local.
# Usage: ./dev.sh   (from the project root).

cd "$(dirname "$0")" || exit 1

trap 'kill 0' EXIT

run() {
  local service="$1" port="$2"
  if [ ! -f "$service/venv/bin/activate" ]; then
    echo "[$service] no venv found at $service/venv — skipping" >&2
    return
  fi
  (
    cd "$service" &&
      source venv/bin/activate &&
      uvicorn app.main:app --reload --port "$port" 2>&1 | sed -u "s/^/[$service] /"
  ) &
}

run question-service 8000
run user-service 8001
run answer-service 8002
run interaction-service 8003

if [ -d frontend-ui/node_modules ]; then
  (cd frontend-ui && npm run dev -- --port 3000 2>&1 | sed -u "s/^/[frontend-ui] /") &
else
  echo "[frontend-ui] no node_modules found — run npm install there first; skipping" >&2
fi

wait
