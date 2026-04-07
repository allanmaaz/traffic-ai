"""
FastAPI Server — Smart Traffic Signal Optimization System
----------------------------------------------------------
Endpoints:
  GET  /               — health check
  GET  /scenarios      — list simulation scenarios
  POST /scenario       — change active scenario
  POST /mode           — switch camera ↔ simulation
  WS   /ws             — real-time traffic state stream (500ms interval)
"""

from __future__ import annotations
import asyncio
import json
import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import WS_BROADCAST_INTERVAL
from detector import VehicleDetector
from traffic_brain import TrafficBrain
from models import (
    ScenarioChangeRequest, ModeChangeRequest,
    ManualOverrideRequest, ManualForceRequest
)

# ─── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
)
logger = logging.getLogger(__name__)

# ─── Shared state ─────────────────────────────────────────────────────────────
detector = VehicleDetector(mode="simulation")
brain    = TrafficBrain()
clients: set[WebSocket] = set()
current_mode     = "simulation"
current_scenario = "rush_hour"


# ─── Background broadcast loop ────────────────────────────────────────────────
async def _broadcast_loop() -> None:
    """Push traffic updates to all connected WebSocket clients."""
    logger.info("Broadcast loop started.")
    while True:
        await asyncio.sleep(WS_BROADCAST_INTERVAL)
        if not clients:
            continue
        try:
            # Get vehicle counts from detector/simulator
            counts = detector.get_counts()

            # Run through the decision brain
            update = brain.process(counts, current_scenario)
            update.mode     = current_mode       # type: ignore[assignment]
            update.scenario = current_scenario
            update.fps      = detector.fps

            payload = update.model_dump_json()

            # Fan-out to all clients (gather silently drops closed sockets)
            dead: set[WebSocket] = set()
            for ws in list(clients):
                try:
                    await ws.send_text(payload)
                except Exception:
                    dead.add(ws)
            clients.difference_update(dead)
        except Exception as exc:
            logger.error("Broadcast error: %s", exc)


# ─── Lifespan ─────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(_broadcast_loop())
    logger.info("🚦 Traffic Brain online — mode: %s", current_mode)
    yield
    task.cancel()
    detector.release()


# ─── FastAPI app ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="Smart Traffic Signal Optimization API",
    version="1.0.0",
    description="Real-time density-based traffic signal controller",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── REST endpoints ───────────────────────────────────────────────────────────

@app.get("/", tags=["health"])
async def health():
    return {
        "status": "online",
        "mode": current_mode,
        "manual_mode": brain._manual_mode,
        "scenario": current_scenario,
        "clients_connected": len(clients),
        "timestamp": time.time(),
    }


@app.get("/scenarios", tags=["control"])
async def list_scenarios():
    return detector.available_scenarios()


@app.post("/scenario", tags=["control"])
async def change_scenario(req: ScenarioChangeRequest):
    global current_scenario
    try:
        detector.set_scenario(req.scenario)
        current_scenario = req.scenario
        return {"status": "ok", "scenario": req.scenario}
    except ValueError as e:
        return JSONResponse(status_code=400, content={"error": str(e)})


@app.post("/mode", tags=["control"])
async def change_mode(req: ModeChangeRequest):
    global current_mode
    detector.set_mode(req.mode)
    current_mode = req.mode
    return {"status": "ok", "mode": req.mode}


@app.post("/manual/toggle", tags=["control"])
async def toggle_manual(req: ManualOverrideRequest):
    brain.set_manual_mode(req.enabled)
    return {"status": "ok", "manual_mode": req.enabled}


@app.post("/manual/force", tags=["control"])
async def force_lane(req: ManualForceRequest):
    brain.force_lane(req.lane)
    return {"status": "ok", "forced": req.lane}


# ─── WebSocket ────────────────────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    clients.add(websocket)
    logger.info("Client connected — total: %d", len(clients))
    try:
        while True:
            # Keep connection alive; client messages are ignored for now
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        clients.discard(websocket)
        logger.info("Client disconnected — total: %d", len(clients))


# ─── Entry point ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
