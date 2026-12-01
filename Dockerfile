# ==============================================================================
# File: 422-P2/Dockerfile
# Project: Emerald City Chess Hub (EC-ChessHub) — CS 422 Project 2
# Author: Enzo Flores (Standings & Docker Lead) with AI assistance
# Created: November 24, 2026
# Last Modified: December 1, 2026
#
# Purpose:
#   Multi-stage production container build for Emerald City Chess Hub.
#
#   - Stage 1 (Node.js Build Environment):
#       Installs frontend dependencies and builds the production React/Vite 
#       static bundle into `frontend/dist/`.
#
#   - Stage 2 (Python Runtime Environment):
#       Sets up the Python 3.11+ server environment, copies the compiled 
#       frontend static assets, prepares the SQLite data directory, and launches 
#       the unified HTTP server via `python3 -m backend.server`.
# ==============================================================================


# ---------- Stage 1: Build the TypeScript React frontend ----------
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

# Install exact versions from the lockfile first so Docker caches this layer
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./
RUN npm run build


# ---------- Stage 2: Python standard-library runtime ----------
FROM python:3.11-slim AS runtime
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=8000 \
    DB_PATH=/app/data/chess_hub.db \
    STATIC_DIR=/app/backend/static

COPY backend/ ./backend/
COPY database/ ./database/
COPY standings/ ./standings/
COPY seed_data.py ./seed_data.py
# Bundled club photos, imported into data/gallery/ once on first start
COPY chessclub_gallery/ ./chessclub_gallery/

# Compiled frontend is served by the Python backend as static files
COPY --from=frontend-builder /app/frontend/dist ./backend/static

# SQLite lives here; docker-compose bind-mounts ./data so it survives rebuilds
RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 8000

# Run as a module so `from database import ...` / `from standings import ...`
# resolve from /app (running `python backend/server.py` would put /app/backend
# on sys.path instead and break those imports).
# When SEED_DATA=true, populate sample data first. seed_data.py is idempotent
# (skips existing members; only fills empty tables), so it is safe on every start.
# A seeding failure is reported but never blocks the server from starting.
CMD ["sh", "-c", "if [ \"$SEED_DATA\" = \"true\" ]; then python seed_data.py || echo 'Seeding failed; starting server anyway'; fi; exec python -m backend.server"]
