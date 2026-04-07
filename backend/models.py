"""
Pydantic models for the Smart Traffic Signal Optimization System.
These define the data contracts between the backend brain and the frontend.
"""

from __future__ import annotations
from pydantic import BaseModel
from typing import Literal, Dict, Optional


SignalState = Literal["GREEN", "YELLOW", "RED"]


class LaneState(BaseModel):
    """Real-time state for a single traffic lane."""
    lane_id: str                   # "N" | "S" | "E" | "W"
    label: str                     # "North" | "South" | etc.
    vehicle_count: int             # detected vehicle count
    signal: SignalState            # current signal colour
    green_timer: float             # seconds remaining in green (if active)
    wait_time: float               # seconds this lane has been waiting
    priority_score: float          # computed priority (for transparency)


class TrafficUpdate(BaseModel):
    """Full system snapshot pushed via WebSocket every 500ms."""
    timestamp: float
    lanes: Dict[str, LaneState]
    active_lane: str               # which lane currently has GREEN
    next_lane: str                 # predicted next-green lane
    cycle_count: int               # total signal cycles since start
    efficiency_gain: float         # % improvement vs fixed-timer baseline
    mode: Literal["simulation", "camera"]
    manual_mode: bool = False
    scenario: Optional[str] = None # active simulation scenario name
    fps: float = 0.0               # detection FPS (0 in simulation mode)


class ScenarioChangeRequest(BaseModel):
    scenario: str


class ModeChangeRequest(BaseModel):
    mode: Literal["simulation", "camera"]


class ManualOverrideRequest(BaseModel):
    enabled: bool


class ManualForceRequest(BaseModel):
    lane: Literal["N", "S", "E", "W"]
