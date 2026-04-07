"""
Global configuration constants for the Traffic Signal Optimization System.
Adjust these values to tune the decision engine behavior.
"""

# ─── Signal Timing ────────────────────────────────────────────────────────────
MIN_GREEN_DURATION = 10   # seconds — minimum green time per lane
MAX_GREEN_DURATION = 60   # seconds — maximum green time per lane
YELLOW_DURATION    = 3    # seconds — yellow transition time
BASE_TIME_PER_CAR  = 2.5  # seconds of green time allocated per vehicle

# ─── Priority Scoring ─────────────────────────────────────────────────────────
# Bonus seconds added per unit of wait time to prevent lane starvation
WAIT_TIME_BONUS_FACTOR = 0.5

# ─── WebSocket ────────────────────────────────────────────────────────────────
WS_BROADCAST_INTERVAL = 0.5   # how often (seconds) to push updates to clients

# ─── Detection ────────────────────────────────────────────────────────────────
YOLO_MODEL          = "yolov8n.pt"   # nano model — fastest for real-time
YOLO_CONF_THRESHOLD = 0.40           # confidence threshold
# COCO class IDs for vehicles: car=2, motorcycle=3, bus=5, truck=7
VEHICLE_CLASSES     = [2, 3, 5, 7]
CAMERA_INDEX        = 0              # default webcam index

# ─── Simulation ───────────────────────────────────────────────────────────────
SIM_UPDATE_INTERVAL = 1.0   # seconds between simulated count updates
SIM_MAX_VEHICLES    = 20    # maximum vehicles per lane in simulation
SIM_SCENARIOS = {
    "rush_hour": {
        "description": "Morning/Evening peak — heavy asymmetric traffic",
        "weights": {"N": 0.8, "S": 0.6, "E": 0.3, "W": 0.2},
    },
    "balanced": {
        "description": "Uniform traffic across all lanes",
        "weights": {"N": 0.5, "S": 0.5, "E": 0.5, "W": 0.5},
    },
    "ghost_congestion": {
        "description": "Classic ghost congestion — one lane empty",
        "weights": {"N": 0.9, "S": 0.1, "E": 0.7, "W": 0.05},
    },
    "night": {
        "description": "Low traffic — sparse vehicles",
        "weights": {"N": 0.1, "S": 0.15, "E": 0.1, "W": 0.08},
    },
    "emergency": {
        "description": "🚨 Ambulance approaching — South lane priority override",
        "weights": {"N": 0.3, "S": 1.0, "E": 0.3, "W": 0.2},
    },
}

LANES = ["N", "S", "E", "W"]
LANE_LABELS = {
    "N": "North",
    "S": "South",
    "E": "East",
    "W": "West",
}
