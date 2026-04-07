"""
Traffic Simulation Engine
--------------------------
Generates realistic vehicle counts per lane based on configurable
time-of-day scenarios, with random micro-fluctuations for demo realism.

No camera or GPU required — runs entirely in Python.
"""

from __future__ import annotations
import random
import math
import time
from config import SIM_MAX_VEHICLES, SIM_SCENARIOS, LANES


class TrafficSimulator:
    """
    Generates synthetic vehicle counts for each lane.

    The simulator uses scenario weights to produce statistically
    believable density distributions, with realistic noise added.
    """

    def __init__(self, scenario: str = "rush_hour") -> None:
        self.scenario = scenario
        self._start_time = time.time()
        self._counts: dict[str, int] = {lane: 0 for lane in LANES}
        self._tick = 0

    # ──────────────────────────────────────────────────────────────
    # Public API
    # ──────────────────────────────────────────────────────────────

    def set_scenario(self, scenario: str) -> None:
        if scenario not in SIM_SCENARIOS:
            raise ValueError(f"Unknown scenario '{scenario}'. "
                             f"Valid: {list(SIM_SCENARIOS.keys())}")
        self.scenario = scenario

    def get_vehicle_counts(self) -> dict[str, int]:
        """Return the latest vehicle count per lane."""
        self._tick += 1
        self._counts = self._compute_counts()
        return dict(self._counts)

    def available_scenarios(self) -> list[dict]:
        return [
            {"id": k, "description": v["description"]}
            for k, v in SIM_SCENARIOS.items()
        ]

    # ──────────────────────────────────────────────────────────────
    # Private helpers
    # ──────────────────────────────────────────────────────────────

    def _compute_counts(self) -> dict[str, int]:
        weights = SIM_SCENARIOS[self.scenario]["weights"]
        elapsed = time.time() - self._start_time

        counts: dict[str, int] = {}
        for lane in LANES:
            base_weight = weights[lane]

            # Add slow sinusoidal drift to simulate traffic waves
            wave = 0.15 * math.sin(elapsed * 0.3 + hash(lane) % 10)
            
            # Add Gaussian noise for realism
            noise = random.gauss(0, 0.08)

            # Occasional randomised burst (simulates arriving platoon)
            burst = 0.3 if random.random() < 0.05 else 0.0

            effective_weight = max(0.0, min(1.0, base_weight + wave + noise + burst))
            raw_count = effective_weight * SIM_MAX_VEHICLES

            # Cars leaving on green — reduce count slightly when green
            counts[lane] = max(0, int(round(raw_count)))

        return counts
