#!/usr/bin/env bash
# Script to host KINET-IQ locally (Backend API + WebSocket + Frontend SPA)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/backend"
echo "⚡ Starting KINET-IQ on http://localhost:8000..."
exec "$SCRIPT_DIR/.venv/bin/python" run.py
