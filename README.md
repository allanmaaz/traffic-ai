# 🚦 Smart Traffic Signal Optimization System
### Hackathon-Ready Prototype · AI-Powered Density-Based Signal Control

> **Eliminates "Ghost Congestion"** — the phenomenon where drivers wait at red lights while adjacent roads are completely empty.

---

## 📐 Architecture

```
hackhack/
├── backend/              ← Python "Traffic Brain"
│   ├── main.py           ← FastAPI server + WebSocket broadcaster
│   ├── traffic_brain.py  ← Decision engine (density → signal timing)
│   ├── detector.py       ← YOLOv8 vehicle detection (camera + sim)
│   ├── simulator.py      ← Traffic simulation engine
│   ├── models.py         ← Pydantic data contracts
│   ├── config.py         ← All tunable constants
│   └── requirements.txt
│
└── frontend/             ← React + Vite dashboard
    └── src/
        ├── App.jsx
        ├── hooks/useTrafficSocket.js   ← WebSocket hook
        └── components/
            ├── IntersectionMap.jsx     ← SVG animated top-down view
            ├── SignalPanel.jsx         ← 4-lane status cards
            ├── DensityChart.jsx        ← Real-time Recharts line chart
            ├── StatsBar.jsx            ← Efficiency metrics ribbon
            ├── ScenarioSelector.jsx    ← Scenario control buttons
            └── ConnectionStatus.jsx
```

---

## 🚀 Quick Start

### 1. Backend Setup (Python)

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server (simulation mode — no camera needed)
python main.py
# → Server running at http://localhost:8000
# → WebSocket at  ws://localhost:8000/ws
```

### 2. Frontend Setup (React)

```bash
cd frontend
npm install
npm run dev
# → Dashboard at http://localhost:5173
```

---

## 🧠 How the Decision Engine Works

```
Every 500ms:
  1. Get vehicle counts per lane [N, S, E, W]
  2. Compute priority score:
       score = vehicle_count + (wait_time × 0.5)
  3. Lane with highest score → gets GREEN
  4. Green duration:
       min(max(count × 2.5s, 10s), 60s)
  5. Yellow (3s) → RED switch → pick next winner
```

### Why this beats fixed timers:

| Situation | Fixed Timer | TrafficAI |
|-----------|-------------|-----------|
| N=15 cars, S=0 cars | S still gets 30s green | S skipped entirely |
| All lanes busy | Blind equal time | Proportional to demand |
| One lane starved | No compensation | Wait-time bonus kicks in |

---

## 🎮 Simulation Scenarios

| Scenario | Description |
|----------|-------------|
| `rush_hour` | Morning/evening peak — heavy North/South traffic |
| `ghost_congestion` | Classic failure mode — one lane always empty |
| `balanced` | Uniform traffic across all 4 lanes |
| `night` | Sparse late-night traffic |

Switch scenarios via the dashboard or API:

```bash
curl -X POST http://localhost:8000/scenario \
  -H "Content-Type: application/json" \
  -d '{"scenario": "ghost_congestion"}'
```

---

## 📷 Camera / YOLOv8 Mode

To use real camera input instead of simulation:

```bash
# Ensure webcam is connected, then hit the mode endpoint:
curl -X POST http://localhost:8000/mode \
  -H "Content-Type: application/json" \
  -d '{"mode": "camera"}'
```

YOLOv8 (`yolov8n.pt`) auto-downloads on first run (~7MB).

ROI regions (N/S/E/W) map to camera frame quadrants. Adjust `DEFAULT_ROIS` in `detector.py` for your camera angle.

---

## 🔌 WebSocket Protocol

**Endpoint:** `ws://localhost:8000/ws`

**Server → Client** (every 500ms):

```json
{
  "timestamp": 1712345678.0,
  "lanes": {
    "N": { "lane_id": "N", "label": "North", "vehicle_count": 12,
           "signal": "GREEN", "green_timer": 23.5, "wait_time": 0,
           "priority_score": 12.0 },
    "S": { "signal": "RED", "vehicle_count": 3, "wait_time": 18.5, ... },
    "E": { "signal": "RED", "vehicle_count": 7, ... },
    "W": { "signal": "RED", "vehicle_count": 1, ... }
  },
  "active_lane": "N",
  "next_lane": "E",
  "cycle_count": 42,
  "efficiency_gain": 34.2,
  "mode": "simulation",
  "scenario": "rush_hour"
}
```

---

## ⚙️ Configuration

Edit `backend/config.py` to tune the engine:

```python
MIN_GREEN_DURATION = 10    # minimum green time (seconds)
MAX_GREEN_DURATION = 60    # maximum green time (seconds)
YELLOW_DURATION    = 3     # yellow phase duration
BASE_TIME_PER_CAR  = 2.5   # seconds of green per detected vehicle
WAIT_TIME_BONUS_FACTOR = 0.5  # anti-starvation multiplier
WS_BROADCAST_INTERVAL  = 0.5  # WebSocket update frequency
```

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.10+, FastAPI, Uvicorn |
| Vision | YOLOv8 (ultralytics), OpenCV |
| Realtime | WebSocket (native) |
| Frontend | React 18, Vite, Recharts |
| Styling | Custom CSS (dark theme, glassmorphism) |

---

## 📊 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check + current state |
| `GET` | `/scenarios` | List all simulation scenarios |
| `POST` | `/scenario` | Switch active scenario |
| `POST` | `/mode` | Switch camera ↔ simulation |
| `WS` | `/ws` | Real-time traffic state stream |

---

*Built for hackathon by Team TrafficAI · 2026*
