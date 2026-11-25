from datetime import datetime, timezone
from typing import Any, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, log_audit, require_roles
from app.database.session import get_db
from app.models import (
    AcousticBaseline,
    AnomalyEvent,
    ApplicationSetting,
    AssetStatus,
    AudioRecording,
    AuditLog,
    BaselineStatus,
    ExtractedFeature,
    Inspection,
    MaintenanceRecord,
    Notification,
    PriorityAssessment,
    PumpAsset,
    TechnicianVerification,
    User,
    UserRole,
    VibrationRecording,
    WorkOrder,
    WorkOrderStatus,
)
from app.priority.engine import DEFAULT_PRIORITY_WEIGHTS
from app.schemas.schemas import (
    AnomalyEventOut,
    PriorityAssessmentOut,
    SettingUpdate,
    WorkOrderAssignRequest,
    WorkOrderCompleteRequest,
    WorkOrderCreate,
    WorkOrderOut,
    WorkOrderUpdate,
    WorkOrderVerifyRequest,
)

router = APIRouter(tags=["Anomalies, Priority, Work Orders & Dashboard"])


# --- Anomalies ---
@router.get("/anomalies", response_model=list[AnomalyEventOut])
def list_anomalies(
    pump_id: Optional[int] = Query(default=None),
    category: Optional[str] = Query(default=None),
    limit: int = Query(default=100, le=300),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(AnomalyEvent)
    if pump_id is not None:
        q = q.filter(AnomalyEvent.pump_id == pump_id)
    if category:
        q = q.filter(AnomalyEvent.category == category)
    return q.order_by(AnomalyEvent.created_at.desc()).limit(limit).all()


@router.get("/anomalies/{anomaly_id}", response_model=AnomalyEventOut)
def get_anomaly(
    anomaly_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ev = db.query(AnomalyEvent).filter(AnomalyEvent.id == anomaly_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Anomaly event not found.")
    return ev


# --- Priority Queue ---
@router.get("/priority-queue")
def get_priority_queue(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pumps = db.query(PumpAsset).order_by(PumpAsset.pump_code.asc()).all()
    queue = []
    for p in pumps:
        latest_prio = (
            db.query(PriorityAssessment)
            .filter(PriorityAssessment.pump_id == p.id)
            .order_by(PriorityAssessment.created_at.desc())
            .first()
        )
        latest_anom = (
            db.query(AnomalyEvent)
            .filter(AnomalyEvent.pump_id == p.id)
            .order_by(AnomalyEvent.created_at.desc())
            .first()
        )
        last_insp = (
            db.query(Inspection)
            .filter(Inspection.pump_id == p.id)
            .order_by(Inspection.recorded_at.desc())
            .first()
        )
        queue.append(
            {
                "pump_id": p.id,
                "pump_code": p.pump_code,
                "pump_name": p.name,
                "location": p.location,
                "asset_status": p.status,
                "households_dependent": p.households_dependent,
                "has_backup_storage": p.has_backup_storage,
                "storage_buffer_hours": p.storage_buffer_hours,
                "is_demo_data": p.is_demo_data,
                "last_inspection_at": last_insp.recorded_at if last_insp else None,
                "anomaly_score": latest_anom.anomaly_score if latest_anom else None,
                "anomaly_category": latest_anom.category if latest_anom else "INSUFFICIENT_DATA",
                "priority_assessment_id": latest_prio.id if latest_prio else None,
                "priority_score": latest_prio.priority_score if latest_prio else 0.0,
                "priority_level": latest_prio.priority_level if latest_prio else "INSUFFICIENT EVIDENCE",
                "factor_breakdown": latest_prio.factor_breakdown if latest_prio else {},
                "recommended_action": latest_prio.recommended_action if latest_prio else "Collect baseline recordings.",
            }
        )

    queue.sort(key=lambda item: item["priority_score"], reverse=True)
    return queue


@router.get("/priority-assessments/{assessment_id}", response_model=PriorityAssessmentOut)
def get_priority_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pa = db.query(PriorityAssessment).filter(PriorityAssessment.id == assessment_id).first()
    if not pa:
        raise HTTPException(status_code=404, detail="Priority assessment not found.")
    return pa


# --- Work Orders ---
@router.get("/work-orders", response_model=list[WorkOrderOut])
def list_work_orders(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    pump_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(WorkOrder).options(
        joinedload(WorkOrder.maintenance_record),
        joinedload(WorkOrder.verification),
    )
    if current_user.role == UserRole.FIELD_TECHNICIAN.value:
        q = q.filter(
            (WorkOrder.assigned_technician_id == current_user.id) | (WorkOrder.assigned_technician_id.is_(None))
        )
    if status_filter:
        q = q.filter(WorkOrder.status == status_filter)
    if pump_id is not None:
        q = q.filter(WorkOrder.pump_id == pump_id)
    return q.order_by(WorkOrder.created_at.desc()).all()


@router.post("/work-orders", response_model=WorkOrderOut, status_code=status.HTTP_201_CREATED)
def create_work_order(
    payload: WorkOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMINISTRATOR, UserRole.SYSTEM_OPERATOR, UserRole.MAINTENANCE_LEAD)
    ),
):
    pump = db.query(PumpAsset).filter(PumpAsset.id == payload.pump_id).first()
    if not pump:
        raise HTTPException(status_code=404, detail="Pump asset not found.")

    code = f"WO-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:5].upper()}"
    initial_status = WorkOrderStatus.ASSIGNED.value if payload.assigned_technician_id else WorkOrderStatus.OPEN.value

    wo = WorkOrder(
        work_order_code=code,
        pump_id=payload.pump_id,
        anomaly_event_id=payload.anomaly_event_id,
        created_by_id=current_user.id,
        assigned_technician_id=payload.assigned_technician_id,
        priority=payload.priority,
        status=initial_status,
        reason=payload.reason,
        instructions=payload.instructions,
        due_date=payload.due_date,
    )
    db.add(wo)
    pump.status = AssetStatus.UNDER_MAINTENANCE.value
    db.flush()

    if payload.assigned_technician_id:
        db.add(
            Notification(
                user_id=payload.assigned_technician_id,
                title=f"New Work Order Assigned: {code}",
                message=f"Pump {pump.pump_code} ({pump.location}) — {payload.priority}.",
                severity="INFO",
                link_url=f"/work-orders/{wo.id}",
            )
        )

    log_audit(db, current_user, "WORK_ORDER_CREATED", "work_order", wo.id, {"code": code, "pump_id": pump.id})
    db.commit()
    return get_work_order(wo.id, db, current_user)


@router.get("/work-orders/{wo_id}", response_model=WorkOrderOut)
def get_work_order(
    wo_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wo = (
        db.query(WorkOrder)
        .options(joinedload(WorkOrder.maintenance_record), joinedload(WorkOrder.verification))
        .filter(WorkOrder.id == wo_id)
        .first()
    )
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found.")
    return wo


@router.put("/work-orders/{wo_id}", response_model=WorkOrderOut)
def update_work_order(
    wo_id: int,
    payload: WorkOrderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wo = db.query(WorkOrder).filter(WorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found.")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(wo, field, val)
    log_audit(db, current_user, "WORK_ORDER_UPDATED", "work_order", wo.id, payload.model_dump(exclude_unset=True))
    db.commit()
    return get_work_order(wo.id, db, current_user)


@router.post("/work-orders/{wo_id}/assign", response_model=WorkOrderOut)
def assign_work_order(
    wo_id: int,
    payload: WorkOrderAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMINISTRATOR, UserRole.SYSTEM_OPERATOR, UserRole.MAINTENANCE_LEAD)
    ),
):
    wo = db.query(WorkOrder).filter(WorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found.")
    tech = db.query(User).filter(User.id == payload.technician_id).first()
    if not tech:
        raise HTTPException(status_code=404, detail="Technician not found.")

    wo.assigned_technician_id = tech.id
    if payload.instructions:
        wo.instructions = payload.instructions
    if wo.status == WorkOrderStatus.OPEN.value:
        wo.status = WorkOrderStatus.ASSIGNED.value

    db.add(
        Notification(
            user_id=tech.id,
            title=f"Work Order Assigned: {wo.work_order_code}",
            message=f"You have been assigned to inspect pump #{wo.pump_id}.",
            severity="INFO",
            link_url=f"/work-orders/{wo.id}",
        )
    )
    log_audit(db, current_user, "WORK_ORDER_ASSIGNED", "work_order", wo.id, {"technician_id": tech.id})
    db.commit()
    return get_work_order(wo.id, db, current_user)


@router.post("/work-orders/{wo_id}/complete", response_model=WorkOrderOut)
def complete_work_order_repair(
    wo_id: int,
    payload: WorkOrderCompleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wo = db.query(WorkOrder).filter(WorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found.")

    now = datetime.now(timezone.utc)
    existing_rec = db.query(MaintenanceRecord).filter(MaintenanceRecord.work_order_id == wo.id).first()
    if existing_rec:
        existing_rec.physical_observations = payload.physical_observations
        existing_rec.confirmed_cause = payload.confirmed_cause
        existing_rec.work_performed = payload.work_performed
        existing_rec.parts_replaced = payload.parts_replaced
        existing_rec.technician_comments = payload.technician_comments
        existing_rec.completed_at = now
    else:
        db.add(
            MaintenanceRecord(
                work_order_id=wo.id,
                technician_id=current_user.id,
                inspection_date=now,
                physical_observations=payload.physical_observations,
                confirmed_cause=payload.confirmed_cause,
                work_performed=payload.work_performed,
                parts_replaced=payload.parts_replaced,
                technician_comments=payload.technician_comments,
                completed_at=now,
            )
        )

    wo.status = WorkOrderStatus.REPAIR_COMPLETED.value
    pump = db.query(PumpAsset).filter(PumpAsset.id == wo.pump_id).first()
    if pump:
        pump.last_maintenance_date = now

    log_audit(
        db,
        current_user,
        "WORK_ORDER_REPAIR_COMPLETED",
        "work_order",
        wo.id,
        {"confirmed_cause": payload.confirmed_cause},
    )
    db.commit()
    return get_work_order(wo.id, db, current_user)


@router.post("/work-orders/{wo_id}/verify", response_model=WorkOrderOut)
def verify_post_repair(
    wo_id: int,
    payload: WorkOrderVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wo = db.query(WorkOrder).filter(WorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found.")

    post_insp = (
        db.query(Inspection)
        .options(
            joinedload(Inspection.audio_recording).joinedload(AudioRecording.extracted_features),
            joinedload(Inspection.anomaly_event),
        )
        .filter(Inspection.id == payload.post_repair_inspection_id, Inspection.pump_id == wo.pump_id)
        .first()
    )
    if not post_insp or not post_insp.audio_recording:
        raise HTTPException(status_code=404, detail="Post-repair inspection with processed audio not found for this pump.")

    # Find pre-repair inspection
    pre_insp = None
    if wo.anomaly_event_id:
        anom = db.query(AnomalyEvent).filter(AnomalyEvent.id == wo.anomaly_event_id).first()
        if anom:
            pre_insp = (
                db.query(Inspection)
                .options(
                    joinedload(Inspection.audio_recording).joinedload(AudioRecording.extracted_features),
                    joinedload(Inspection.anomaly_event),
                )
                .filter(Inspection.id == anom.inspection_id)
                .first()
            )
    if not pre_insp:
        pre_insp = (
            db.query(Inspection)
            .options(
                joinedload(Inspection.audio_recording).joinedload(AudioRecording.extracted_features),
                joinedload(Inspection.anomaly_event),
            )
            .filter(Inspection.pump_id == wo.pump_id, Inspection.id < post_insp.id)
            .order_by(Inspection.recorded_at.desc())
            .first()
        )

    feature_comparison: dict[str, Any] = {}
    if (
        pre_insp
        and pre_insp.audio_recording
        and pre_insp.audio_recording.extracted_features
        and post_insp.audio_recording.extracted_features
    ):
        pre_stats = pre_insp.audio_recording.extracted_features.summary_stats
        post_stats = post_insp.audio_recording.extracted_features.summary_stats
        for key in ["spectral_centroid_hz", "spectral_bandwidth_hz", "spectral_rolloff_hz", "zero_crossing_rate", "rms_energy"]:
            if key in pre_stats and key in post_stats:
                pre_v = float(pre_stats[key])
                post_v = float(post_stats[key])
                feature_comparison[key] = {
                    "before": pre_v,
                    "after": post_v,
                    "delta": round(post_v - pre_v, 5),
                }

        # Include vibration comparison if available
        if (
            pre_insp.vibration_recording
            and pre_insp.vibration_recording.extracted_features
            and post_insp.vibration_recording
            and post_insp.vibration_recording.extracted_features
        ):
            v_pre = pre_insp.vibration_recording.extracted_features.summary_stats
            v_post = post_insp.vibration_recording.extracted_features.summary_stats
            for v_key in ["rms_magnitude_mps2", "peak_accel_mps2", "crest_factor", "kurtosis"]:
                if v_key in v_pre and v_key in v_post:
                    feature_comparison[f"vibration_{v_key}"] = {
                        "before": float(v_pre[v_key]),
                        "after": float(v_post[v_key]),
                        "delta": round(float(v_post[v_key]) - float(v_pre[v_key]), 4),
                    }

        feature_comparison["before_anomaly_score"] = pre_insp.anomaly_event.anomaly_score if pre_insp.anomaly_event else None
        feature_comparison["after_anomaly_score"] = post_insp.anomaly_event.anomaly_score if post_insp.anomaly_event else None

    existing_ver = db.query(TechnicianVerification).filter(TechnicianVerification.work_order_id == wo.id).first()
    if existing_ver:
        db.delete(existing_ver)
        db.flush()

    ver = TechnicianVerification(
        work_order_id=wo.id,
        verified_by_id=current_user.id,
        pre_repair_inspection_id=pre_insp.id if pre_insp else None,
        post_repair_inspection_id=post_insp.id,
        issue_resolved=payload.issue_resolved,
        feature_comparison=feature_comparison,
        verification_notes=payload.verification_notes,
        recalibration_recommended=payload.recalibration_recommended,
    )
    db.add(ver)

    wo.status = WorkOrderStatus.VERIFIED.value if payload.issue_resolved else WorkOrderStatus.IN_PROGRESS.value
    pump = db.query(PumpAsset).filter(PumpAsset.id == wo.pump_id).first()
    if pump:
        pump.status = AssetStatus.STABLE.value if payload.issue_resolved else AssetStatus.INSPECTION_REQUIRED.value

    if payload.recalibration_recommended:
        baseline = db.query(AcousticBaseline).filter(AcousticBaseline.pump_id == wo.pump_id).first()
        if baseline:
            baseline.status = BaselineStatus.NEEDS_RECALIBRATION.value

    log_audit(
        db,
        current_user,
        "WORK_ORDER_VERIFIED",
        "work_order",
        wo.id,
        {"issue_resolved": payload.issue_resolved, "recalibration_recommended": payload.recalibration_recommended},
    )
    db.commit()
    return get_work_order(wo.id, db, current_user)


@router.get("/work-orders/{wo_id}/comparison")
def get_before_after_comparison(
    wo_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wo = (
        db.query(WorkOrder)
        .options(joinedload(WorkOrder.verification))
        .filter(WorkOrder.id == wo_id)
        .first()
    )
    if not wo or not wo.verification:
        raise HTTPException(status_code=404, detail="Post-repair verification not found for this work order.")

    def _pack_insp(insp_id: Optional[int]):
        if not insp_id:
            return None
        insp = (
            db.query(Inspection)
            .options(
                joinedload(Inspection.audio_recording).joinedload(AudioRecording.quality_report),
                joinedload(Inspection.audio_recording).joinedload(AudioRecording.extracted_features),
                joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.quality_report),
                joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.extracted_features),
                joinedload(Inspection.anomaly_event),
            )
            .filter(Inspection.id == insp_id)
            .first()
        )
        if not insp or not insp.audio_recording:
            return None
        return {
            "inspection_id": insp.id,
            "recorded_at": insp.recorded_at,
            "recording_id": insp.audio_recording.id,
            "waveform_summary": insp.audio_recording.waveform_summary,
            "spectrogram_summary": insp.audio_recording.spectrogram_summary,
            "vibration_summary": insp.vibration_recording.raw_data_summary if insp.vibration_recording else None,
            "vibration_fft": insp.vibration_recording.fft_spectrum_summary if insp.vibration_recording else None,
            "summary_stats": insp.audio_recording.extracted_features.summary_stats if insp.audio_recording.extracted_features else {},
            "vibration_stats": insp.vibration_recording.extracted_features.summary_stats if insp.vibration_recording and insp.vibration_recording.extracted_features else {},
            "anomaly_score": insp.anomaly_event.anomaly_score if insp.anomaly_event else None,
            "anomaly_category": insp.anomaly_event.category if insp.anomaly_event else None,
        }

    return {
        "work_order_id": wo.id,
        "work_order_code": wo.work_order_code,
        "issue_resolved": wo.verification.issue_resolved,
        "verification_notes": wo.verification.verification_notes,
        "recalibration_recommended": wo.verification.recalibration_recommended,
        "feature_comparison": wo.verification.feature_comparison,
        "before": _pack_insp(wo.verification.pre_repair_inspection_id),
        "after": _pack_insp(wo.verification.post_repair_inspection_id),
    }


# --- Dashboard & Analytics ---
@router.get("/dashboard/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_pumps = db.query(PumpAsset).count()
    stable_pumps = db.query(PumpAsset).filter(PumpAsset.status == AssetStatus.STABLE.value).count()
    requiring_inspection = db.query(PumpAsset).filter(PumpAsset.status == AssetStatus.INSPECTION_REQUIRED.value).count()
    monitoring_pumps = db.query(PumpAsset).filter(PumpAsset.status == AssetStatus.MONITORING.value).count()

    active_work_orders = (
        db.query(WorkOrder)
        .filter(WorkOrder.status.in_([WorkOrderStatus.OPEN.value, WorkOrderStatus.ASSIGNED.value, WorkOrderStatus.IN_PROGRESS.value]))
        .count()
    )
    completed_maintenance = (
        db.query(WorkOrder)
        .filter(WorkOrder.status.in_([WorkOrderStatus.REPAIR_COMPLETED.value, WorkOrderStatus.VERIFIED.value, WorkOrderStatus.CLOSED.value]))
        .count()
    )
    total_inspections = db.query(Inspection).count()
    demo_pumps_count = db.query(PumpAsset).filter(PumpAsset.is_demo_data.is_(True)).count()

    return {
        "total_pumps": total_pumps,
        "stable_pumps": stable_pumps,
        "pumps_requiring_inspection": requiring_inspection,
        "monitoring_pumps": monitoring_pumps,
        "active_work_orders": active_work_orders,
        "pending_inspections": requiring_inspection,
        "completed_maintenance_cases": completed_maintenance,
        "total_inspections": total_inspections,
        "contains_demo_data": demo_pumps_count > 0,
    }


@router.get("/dashboard/analytics")
def get_dashboard_analytics(
    pump_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Pump status distribution
    pumps = db.query(PumpAsset).all()
    status_counts: dict[str, int] = {}
    for p in pumps:
        status_counts[p.status] = status_counts.get(p.status, 0) + 1

    # Work order distribution
    wos = db.query(WorkOrder).all()
    wo_counts: dict[str, int] = {}
    for w in wos:
        wo_counts[w.status] = wo_counts.get(w.status, 0) + 1

    # Anomaly trend over time
    anom_q = db.query(AnomalyEvent).order_by(AnomalyEvent.created_at.asc())
    if pump_id is not None:
        anom_q = anom_q.filter(AnomalyEvent.pump_id == pump_id)
    anomalies = anom_q.limit(150).all()

    pump_map = {p.id: p.pump_code for p in pumps}
    anomaly_trend = [
        {
            "id": a.id,
            "pump_id": a.pump_id,
            "pump_code": pump_map.get(a.pump_id, f"#{a.pump_id}"),
            "date": a.created_at.isoformat(),
            "anomaly_score": a.anomaly_score,
            "category": a.category,
            "recording_quality": a.recording_quality,
            "is_repeated_deviation": a.is_repeated_deviation,
            "is_demo_data": a.is_demo_data,
        }
        for a in anomalies
    ]

    return {
        "pump_status_distribution": [{"status": k, "count": v} for k, v in status_counts.items()],
        "work_order_distribution": [{"status": k, "count": v} for k, v in wo_counts.items()],
        "anomaly_trend": anomaly_trend,
    }


# --- Notifications, Audit Logs, Settings ---
@router.get("/notifications")
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Notification)
        .filter((Notification.user_id == current_user.id) | (Notification.user_id.is_(None)))
        .order_by(Notification.created_at.desc())
        .limit(30)
        .all()
    )


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    n = db.query(Notification).filter(Notification.id == notif_id).first()
    if n:
        n.is_read = True
        db.commit()
    return {"ok": True}


@router.get("/audit-logs")
def list_audit_logs(
    limit: int = Query(default=100, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.MAINTENANCE_LEAD)),
):
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()


@router.get("/settings")
def list_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = db.query(ApplicationSetting).all()
    return {r.key: {"value": r.value, "description": r.description, "updated_at": r.updated_at} for r in rows}


@router.put("/settings/{key}")
def update_setting(
    key: str,
    payload: SettingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR)),
):
    row = db.query(ApplicationSetting).filter(ApplicationSetting.key == key).first()
    if row:
        row.value = payload.value
        if payload.description is not None:
            row.description = payload.description
        row.updated_by_id = current_user.id
    else:
        row = ApplicationSetting(
            key=key,
            value=payload.value,
            description=payload.description,
            updated_by_id=current_user.id,
        )
        db.add(row)
    log_audit(db, current_user, "SETTING_UPDATED", "application_setting", key, {"value": payload.value})
    db.commit()
    return {"key": row.key, "value": row.value, "description": row.description}
