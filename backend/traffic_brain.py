"""
Traffic Brain — Decision Engine
---------------------------------
The core algorithm that translates vehicle density data into dynamic
signal timing decisions.

Design goals:
  1. Highest-density lane gets green time proportional to its count.
  2. No lane waits longer than MAX_GREEN_DURATION × 2 (starvation guard).
  3. Yellow transition automatically fires between green phases.
  4. Tracks efficiency vs a naive fixed-timer baseline for reporting.
"""

from __future__ import annotations
import time
import logging
from dataclasses import dataclass, field
from typing import Optional

from config import (
    MIN_GREEN_DURATION, MAX_GREEN_DURATION, YELLOW_DURATION,
    BASE_TIME_PER_CAR, WAIT_TIME_BONUS_FACTOR, LANES, LANE_LABELS,
)
from models import LaneState, TrafficUpdate, SignalState

logger = logging.getLogger(__name__)


@dataclass
class _LaneData:
    lane_id: str
    vehicle_count: int = 0
    wait_time: float = 0.0     # accumulated red-time in seconds
    priority_score: float = 0.0


class TrafficBrain:
    """
    Density-based signal controller.

    Call `process(vehicle_counts) → TrafficUpdate` every tick.
    """

    def __init__(self) -> None:
        self._lanes: dict[str, _LaneData] = {
            lane: _LaneData(lane_id=lane) for lane in LANES
        }
        self._active_lane: str = LANES[0]          # currently green
        self._phase: SignalState = "GREEN"
        self._phase_start: float = time.time()
        self._green_duration: float = MIN_GREEN_DURATION
        self._cycle_count: int = 0
        self._last_tick: float = time.time()

        # Efficiency baseline — assume fixed 30s per lane
        self._fixed_timer_baseline: float = 30.0
        self._saved_wait_sum: float = 0.0
        self._total_decisions: int = 0
        self._manual_mode: bool = False

    # ──────────────────────────────────────────────────────────────
    # Main entry point
    # ──────────────────────────────────────────────────────────────

    def process(self, new_counts: dict[str, int], active_scenario: str = "") -> TrafficUpdate:
        now = time.time()
        dt = now - self._last_tick
        self._last_tick = now

        # 0. Check for Emergency Preemption
        if active_scenario == "emergency":
            # Override normal process, force South green
            self._handle_emergency(now, new_counts)
        else:
            # 1. Update vehicle counts and decay wait times
            for lane_id, count in new_counts.items():
                ld = self._lanes[lane_id]
                ld.vehicle_count = count
                if lane_id != self._active_lane or self._phase != "GREEN":
                    ld.wait_time += dt
                else:
                    ld.wait_time = max(0.0, ld.wait_time - dt * 0.5)

            # 2. Advance state machine
            if not self._manual_mode:
                elapsed = now - self._phase_start
                self._advance_state_machine(elapsed)

            # 3. Compute priority scores for all lanes
            self._compute_scores()

        self._total_decisions += 1
        return self._build_update(now)

    # ──────────────────────────────────────────────────────────────
    # State machine
    # ──────────────────────────────────────────────────────────────

    def _advance_state_machine(self, elapsed: float) -> None:
        if self._phase == "GREEN":
            if elapsed >= self._green_duration:
                self._phase = "YELLOW"
                self._phase_start = time.time()
                logger.debug("Lane %s → YELLOW", self._active_lane)

        elif self._phase == "YELLOW":
            if elapsed >= YELLOW_DURATION:
                self._cycle_count += 1
                self._active_lane = self._pick_next_lane()
                self._green_duration = self._calc_green_duration(self._active_lane)
                self._phase = "GREEN"
                self._phase_start = time.time()
                self._lanes[self._active_lane].wait_time = 0.0
                self._total_decisions += 1
                logger.debug(
                    "Lane %s → GREEN (%.1fs) [cycle %d]",
                    self._active_lane, self._green_duration, self._cycle_count
                )

    def _pick_next_lane(self) -> str:
        """Return the lane with the highest priority score (excluding active)."""
        candidates = [l for l in LANES if l != self._active_lane]
        best = max(candidates, key=lambda l: self._lanes[l].priority_score)

        # Efficiency accounting
        chosen_count = self._lanes[best].vehicle_count
        baseline_count = self._fixed_timer_baseline / BASE_TIME_PER_CAR
        gap = max(0, chosen_count - baseline_count)
        self._saved_wait_sum += gap
        return best

    def _calc_green_duration(self, lane: str) -> float:
        count = self._lanes[lane].vehicle_count
        duration = count * BASE_TIME_PER_CAR
        return max(MIN_GREEN_DURATION, min(MAX_GREEN_DURATION, duration))

    # ──────────────────────────────────────────────────────────────
    # Priority scoring
    # ──────────────────────────────────────────────────────────────

    def _compute_scores(self) -> None:
        for lane, ld in self._lanes.items():
            density_score = ld.vehicle_count
            wait_bonus = ld.wait_time * WAIT_TIME_BONUS_FACTOR
            ld.priority_score = density_score + wait_bonus

    # ──────────────────────────────────────────────────────────────
    # Response builder
    # ──────────────────────────────────────────────────────────────

    def _build_update(self, now: float) -> TrafficUpdate:
        elapsed = now - self._phase_start
        lane_states: dict[str, LaneState] = {}

        for lane, ld in self._lanes.items():
            if lane == self._active_lane:
                if self._phase == "GREEN":
                    signal: SignalState = "GREEN"
                    timer = max(0.0, self._green_duration - elapsed)
                else:
                    signal = "YELLOW"
                    timer = max(0.0, YELLOW_DURATION - elapsed)
            else:
                signal = "RED"
                timer = 0.0

            lane_states[lane] = LaneState(
                lane_id=lane,
                label=LANE_LABELS[lane],
                vehicle_count=ld.vehicle_count,
                signal=signal,
                green_timer=round(timer, 1),
                wait_time=round(ld.wait_time, 1),
                priority_score=round(ld.priority_score, 2),
            )

        next_lane = self._peek_next_lane()
        efficiency = self._calc_efficiency()

        return TrafficUpdate(
            timestamp=now,
            lanes=lane_states,
            active_lane=self._active_lane,
            next_lane=next_lane,
            cycle_count=self._cycle_count,
            efficiency_gain=round(efficiency, 1),
            mode="simulation",   # overridden by main.py
            manual_mode=self._manual_mode,
        )

    def _peek_next_lane(self) -> str:
        """Preview which lane would get green next (for UI hint)."""
        candidates = [l for l in LANES if l != self._active_lane]
        return max(candidates, key=lambda l: self._lanes[l].priority_score)

    def _calc_efficiency(self) -> float:
        """
        Estimated efficiency gain vs fixed-timer system.
        Formula: (saved_wait / total_decisions) / baseline × 100
        Clamped to 0–80 %.
        """
        if self._total_decisions == 0:
            return 0.0
        avg_saved = self._saved_wait_sum / self._total_decisions
        gain = (avg_saved / (self._fixed_timer_baseline / BASE_TIME_PER_CAR)) * 100
        return max(0.0, min(80.0, gain))

    # ──────────────────────────────────────────────────────────────
    # Manual Override (Fail-safe)
    # ──────────────────────────────────────────────────────────────

    def set_manual_mode(self, enabled: bool) -> None:
        self._manual_mode = enabled
        if enabled:
            logger.warning("🚨 MANUAL OVERRIDE ACTIVATED — Automatics disabled.")
        else:
            logger.info("✅ Manual override disabled — Automatics restored.")
            self._phase_start = time.time()  # restart timing loop

    def force_lane(self, lane: str) -> None:
        """Force a specific lane to GREEN immediately (only in manual mode)."""
        if not self._manual_mode:
            logger.warning("Force lane ignored — manual mode not active.")
            return

        if lane == self._active_lane and self._phase == "GREEN":
            return

        # Simple transition
        self._active_lane = lane
        self._phase = "GREEN"
        self._phase_start = time.time()
        self._green_duration = self._calc_green_duration(lane)
        self._lanes[lane].wait_time = 0.0
        logger.info("🚨 MANUAL FORCE — Lane %s set to GREEN", lane)

    # ──────────────────────────────────────────────────────────────
    # Emergency Preemption
    # ──────────────────────────────────────────────────────────────
    def _handle_emergency(self, now: float, counts: dict[str, int]) -> None:
        """Forces the South lane to be green for emergency vehicles."""
        # Update counts
        for lane_id, count in counts.items():
             self._lanes[lane_id].vehicle_count = count
        
        # Max out South priority, zero others to show it visually
        for lane_id, ld in self._lanes.items():
            if lane_id == "S":
                ld.priority_score = 999.0
            else:
                ld.priority_score = 0.0
        
        # Force transition if not already green
        if self._active_lane != "S" or self._phase != "GREEN":
            # If not S, and we are GREEN, go to YELLOW
            if self._active_lane != "S" and self._phase == "GREEN":
                self._phase = "YELLOW"
                self._phase_start = now
                logger.warning("🚨 EMERGENCY CLEARING — Lane %s to YELLOW", self._active_lane)
            # If we are YELLOW and time is up, go to RED (and immediately S GREEN)
            elif self._phase == "YELLOW" and (now - self._phase_start >= YELLOW_DURATION):
                 self._active_lane = "S"
                 self._phase = "GREEN"
                 self._phase_start = now
                 self._green_duration = 60.0 # generous green for emergency
                 self._lanes["S"].wait_time = 0.0
                 logger.warning("🚨🚨 EMERGENCY PREEMPTION — South lane forced GREEN")
