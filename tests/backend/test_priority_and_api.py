from pathlib import Path
import sys

API_DIR = Path(__file__).resolve().parents[2] / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from app.priority.engine import compute_community_priority


def test_priority_engine_high_vs_low():
    high = compute_community_priority(
        latest_anomaly_score=0.82,
        anomaly_category="SIGNIFICANT_DEVIATION",
        is_repeated_deviation=True,
        households_dependent=400,
        has_backup_storage=False,
        storage_buffer_hours=0.0,
        repeat_issue_count=3,
        has_assigned_technician=False,
        days_since_last_maintenance=240,
    )
    assert high.priority_level == "HIGH PRIORITY"
    assert high.priority_score >= 65.0

    low = compute_community_priority(
        latest_anomaly_score=0.12,
        anomaly_category="NORMAL",
        is_repeated_deviation=False,
        households_dependent=40,
        has_backup_storage=True,
        storage_buffer_hours=18.0,
        repeat_issue_count=0,
        has_assigned_technician=True,
        days_since_last_maintenance=15,
    )
    assert low.priority_level == "LOW PRIORITY"
    assert low.priority_score < 40.0


def test_priority_engine_insufficient_evidence():
    res = compute_community_priority(
        latest_anomaly_score=None,
        anomaly_category="INSUFFICIENT_DATA",
        is_repeated_deviation=False,
        households_dependent=300,
        has_backup_storage=False,
        storage_buffer_hours=0.0,
        repeat_issue_count=0,
        has_assigned_technician=True,
        days_since_last_maintenance=None,
    )
    assert res.priority_level == "INSUFFICIENT EVIDENCE"
