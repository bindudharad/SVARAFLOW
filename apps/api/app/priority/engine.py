from dataclasses import dataclass
from typing import Any, Optional


DEFAULT_PRIORITY_WEIGHTS = {
    "anomaly_severity_trend": 0.35,
    "households_dependent": 0.25,
    "storage_backup_condition": 0.20,
    "repeat_issue_history": 0.10,
    "technician_response_context": 0.10,
}


@dataclass
class PriorityResult:
    priority_score: float
    priority_level: str
    factor_breakdown: dict[str, Any]
    weights_used: dict[str, float]
    recommended_action: str


def compute_community_priority(
    latest_anomaly_score: Optional[float],
    anomaly_category: str,
    is_repeated_deviation: bool,
    households_dependent: int,
    has_backup_storage: bool,
    storage_buffer_hours: float,
    repeat_issue_count: int,
    has_assigned_technician: bool,
    days_since_last_maintenance: Optional[int],
    weights: Optional[dict[str, float]] = None,
) -> PriorityResult:
    """
    Transparent, configurable community-impact prioritization engine.
    Initial weights are provisional demonstration settings.
    """
    w = weights or DEFAULT_PRIORITY_WEIGHTS

    if latest_anomaly_score is None or anomaly_category in ("INSUFFICIENT_DATA", "REJECTED_AUDIO"):
        # Still compute community context but mark evidence insufficient for acoustic ranking
        return PriorityResult(
            priority_score=0.0,
            priority_level="INSUFFICIENT EVIDENCE",
            factor_breakdown={
                "anomaly_severity_trend": {
                    "raw_score": 0.0,
                    "weighted_contribution": 0.0,
                    "note": f"Acoustic evidence unavailable ({anomaly_category}).",
                },
                "households_dependent": {
                    "raw_score": min(100.0, (households_dependent / 500.0) * 100.0),
                    "weighted_contribution": 0.0,
                    "note": f"{households_dependent} households served.",
                },
                "storage_backup_condition": {
                    "raw_score": 100.0 if not has_backup_storage else max(10.0, 80.0 - storage_buffer_hours * 3.0),
                    "weighted_contribution": 0.0,
                    "note": "No backup storage" if not has_backup_storage else f"{storage_buffer_hours:.1f}h buffer",
                },
            },
            weights_used=w,
            recommended_action="Collect approved baseline / valid recording to enable priority scoring.",
        )

    # 1. Anomaly severity & trend (0-100)
    anom_raw = min(100.0, latest_anomaly_score * 100.0 + (15.0 if is_repeated_deviation else 0.0))

    # 2. Households dependent (0-100, saturates around 500 households)
    hh_raw = min(100.0, (max(households_dependent, 0) / 500.0) * 100.0)

    # 3. Storage / backup condition (100 = no backup; lower if buffer hours exist)
    if not has_backup_storage or storage_buffer_hours <= 0:
        backup_raw = 100.0
    else:
        backup_raw = max(10.0, 90.0 - min(storage_buffer_hours, 24.0) * 3.3)

    # 4. Repeat issue history (0-100)
    repeat_raw = min(100.0, repeat_issue_count * 25.0)

    # 5. Technician response context (unassigned or overdue maintenance increases urgency)
    tech_raw = 40.0 if not has_assigned_technician else 15.0
    if days_since_last_maintenance is not None and days_since_last_maintenance > 180:
        tech_raw = min(100.0, tech_raw + 45.0)
    elif days_since_last_maintenance is None:
        tech_raw = min(100.0, tech_raw + 30.0)

    c_anom = anom_raw * w["anomaly_severity_trend"]
    c_hh = hh_raw * w["households_dependent"]
    c_backup = backup_raw * w["storage_backup_condition"]
    c_repeat = repeat_raw * w["repeat_issue_history"]
    c_tech = tech_raw * w["technician_response_context"]

    total_score = round(c_anom + c_hh + c_backup + c_repeat + c_tech, 2)

    if total_score >= 65.0:
        level = "HIGH PRIORITY"
        action = "Dispatch field technician for physical inspection and create work order."
    elif total_score >= 40.0:
        level = "MEDIUM PRIORITY"
        action = "Schedule inspection in upcoming maintenance window and monitor trend."
    else:
        level = "LOW PRIORITY"
        action = "Continue routine acoustic monitoring."

    breakdown = {
        "anomaly_severity_trend": {
            "raw_score": round(anom_raw, 1),
            "weighted_contribution": round(c_anom, 2),
            "note": f"Anomaly score {latest_anomaly_score:.2f}" + (" (repeated deviation)" if is_repeated_deviation else ""),
        },
        "households_dependent": {
            "raw_score": round(hh_raw, 1),
            "weighted_contribution": round(c_hh, 2),
            "note": f"{households_dependent} dependent households",
        },
        "storage_backup_condition": {
            "raw_score": round(backup_raw, 1),
            "weighted_contribution": round(c_backup, 2),
            "note": "No backup storage" if not has_backup_storage else f"{storage_buffer_hours:.1f}h backup buffer",
        },
        "repeat_issue_history": {
            "raw_score": round(repeat_raw, 1),
            "weighted_contribution": round(c_repeat, 2),
            "note": f"{repeat_issue_count} prior anomaly/maintenance flags",
        },
        "technician_response_context": {
            "raw_score": round(tech_raw, 1),
            "weighted_contribution": round(c_tech, 2),
            "note": "Technician assigned" if has_assigned_technician else "No assigned technician",
        },
    }

    return PriorityResult(
        priority_score=total_score,
        priority_level=level,
        factor_breakdown=breakdown,
        weights_used=w,
        recommended_action=action,
    )
