"""
YOLOv8 Vehicle Detector
------------------------
Supports two modes:
  • "camera"     — reads from a webcam or video file, runs YOLOv8 inference
  • "simulation" — delegates to the TrafficSimulator (no GPU needed)

The detector returns vehicle counts per ROI (Region Of Interest) mapped to
the four traffic lanes: N, S, E, W.
"""

from __future__ import annotations
import time
import logging
from typing import Optional

# cv2 and numpy are only needed in camera mode — lazy-import so the server
# boots cleanly in simulation mode without those heavy packages.
try:
    import cv2
    import numpy as np
    _CV2_AVAILABLE = True
except ImportError:
    _CV2_AVAILABLE = False
    cv2 = None  # type: ignore
    np = None   # type: ignore

from config import (
    YOLO_MODEL, YOLO_CONF_THRESHOLD, VEHICLE_CLASSES, CAMERA_INDEX, LANES
)
from simulator import TrafficSimulator

logger = logging.getLogger(__name__)


# ─── ROI definitions (fractions of frame: x1, y1, x2, y2) ────────────────────
# These divide a typical camera frame into 4 quadrants, one per lane.
DEFAULT_ROIS: dict[str, tuple[float, float, float, float]] = {
    "N": (0.25, 0.0,  0.75, 0.45),   # North — top center
    "S": (0.25, 0.55, 0.75, 1.0),    # South — bottom center
    "E": (0.55, 0.25, 1.0,  0.75),   # East  — right center
    "W": (0.0,  0.25, 0.45, 0.75),   # West  — left center
}


class VehicleDetector:
    """
    Unified vehicle detection interface (camera + simulation).
    """

    def __init__(self, mode: str = "simulation",
                 source: Optional[str | int] = None) -> None:
        self.mode = mode
        self._simulator = TrafficSimulator()
        self._model = None
        self._cap = None
        self._frame_count = 0
        self._last_fps_time = time.time()
        self._fps = 0.0

        if mode == "camera":
            self._init_camera(source)

    # ──────────────────────────────────────────────────────────────
    # Public API
    # ──────────────────────────────────────────────────────────────

    def get_counts(self) -> dict[str, int]:
        """Return vehicle counts per lane (N/S/E/W)."""
        if self.mode == "simulation":
            return self._simulator.get_vehicle_counts()
        return self._detect_from_frame()

    @property
    def fps(self) -> float:
        return self._fps

    def set_mode(self, mode: str, source: Optional[str | int] = None) -> None:
        if self.mode == "camera" and self._cap:
            self._cap.release()
        self.mode = mode
        if mode == "camera":
            self._init_camera(source)

    def set_scenario(self, scenario: str) -> None:
        self._simulator.set_scenario(scenario)

    def available_scenarios(self) -> list[dict]:
        return self._simulator.available_scenarios()

    def release(self) -> None:
        if self._cap:
            self._cap.release()

    # ──────────────────────────────────────────────────────────────
    # Camera / YOLO internals
    # ──────────────────────────────────────────────────────────────

    def _init_camera(self, source: Optional[str | int]) -> None:
        if not _CV2_AVAILABLE:
            logger.warning("cv2 not installed. Camera mode unavailable. Falling back to simulation.")
            self.mode = "simulation"
            return
        try:
            from ultralytics import YOLO
            logger.info("Loading YOLOv8 model: %s", YOLO_MODEL)
            self._model = YOLO(YOLO_MODEL)
            cap_source = source if source is not None else CAMERA_INDEX
            self._cap = cv2.VideoCapture(cap_source)
            if not self._cap.isOpened():
                raise RuntimeError(f"Cannot open video source: {cap_source}")
            logger.info("Camera initialised — source: %s", cap_source)
        except Exception as exc:
            logger.error("Camera init failed (%s). Falling back to simulation.", exc)
            self.mode = "simulation"

    def _detect_from_frame(self) -> dict[str, int]:
        if not _CV2_AVAILABLE or not self._cap or not self._cap.isOpened():
            return {lane: 0 for lane in LANES}

        ret, frame = self._cap.read()
        if not ret:
            # Loop video file if we hit end-of-stream
            self._cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            return {lane: 0 for lane in LANES}

        h, w = frame.shape[:2]
        results = self._model(frame,
                              conf=YOLO_CONF_THRESHOLD,
                              classes=VEHICLE_CLASSES,
                              verbose=False)[0]

        boxes = results.boxes.xyxy.cpu().numpy() if results.boxes else np.array([])

        counts: dict[str, int] = {}
        for lane, (rx1, ry1, rx2, ry2) in DEFAULT_ROIS.items():
            roi = (int(rx1 * w), int(ry1 * h), int(rx2 * w), int(ry2 * h))
            counts[lane] = self._count_in_roi(boxes, roi)

        # FPS tracking
        self._frame_count += 1
        now = time.time()
        if now - self._last_fps_time >= 1.0:
            self._fps = self._frame_count / (now - self._last_fps_time)
            self._frame_count = 0
            self._last_fps_time = now

        return counts

    @staticmethod
    def _count_in_roi(boxes, roi: tuple[int, int, int, int]) -> int:
        """Count bounding boxes whose centre falls within the ROI."""
        if not _CV2_AVAILABLE or boxes is None or boxes.size == 0:
            return 0
        rx1, ry1, rx2, ry2 = roi
        cx = (boxes[:, 0] + boxes[:, 2]) / 2
        cy = (boxes[:, 1] + boxes[:, 3]) / 2
        mask = (cx >= rx1) & (cx <= rx2) & (cy >= ry1) & (cy <= ry2)
        return int(mask.sum())
