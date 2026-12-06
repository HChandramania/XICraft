"""Allowlisted display statistics; never numerical-engine evidence."""
import math
import re
from .domain import FrozenModel, Number


class ReportedPair(FrozenModel):
    home: Number | None = None
    away: Number | None = None


class ReportedStatistics(FrozenModel):
    possession: ReportedPair
    shots: ReportedPair
    shots_on_target: ReportedPair
    xg: ReportedPair


def reported_statistics(rows: object) -> ReportedStatistics:
    """Missing, malformed or conflicting values stay unknown, including per side."""
    fields = {"possession": ("BallPossesion", 100, False), "shots": ("total_shots", 2000, True),
              "shots_on_target": ("ShotsOnTarget", 2000, True), "xg": ("expected_goals", 200, False)}
    output = {}
    for field, (key, maximum, integer) in fields.items():
        values = {}
        for side in ("home", "away"):
            parsed = []
            for row in rows if isinstance(rows, list) else []:
                if not isinstance(row, dict) or row.get("key") != key:
                    continue
                raw = row.get(side)
                if type(raw) not in (str, int, float) or (isinstance(raw, str) and not re.fullmatch(r"\d+(?:\.\d+)?", raw)):
                    parsed.append(None)
                    continue
                try:
                    value = float(raw)
                except (ValueError, OverflowError):
                    value = math.nan
                parsed.append(value if math.isfinite(value) and 0 <= value <= maximum and (not integer or value.is_integer()) else None)
            values[side] = parsed[0] if parsed and parsed[0] is not None and all(v == parsed[0] for v in parsed) else None
        output[field] = ReportedPair(**values)
    return ReportedStatistics(**output)
