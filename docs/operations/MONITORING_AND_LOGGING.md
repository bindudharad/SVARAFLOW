# System Monitoring & Audit Observability — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. System Health & Probes

SVARAFLOW provides a dedicated public health check endpoint:

`GET /health`

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "service": "svaraflow-api",
  "version": "1.0.0"
}
```

In containerized deployments, the Docker Compose health check periodically verifies service uptime:
```yaml
healthcheck:
  test: ["CMD-SHELL", "curl -f http://localhost:8000/health || exit 1"]
  interval: 10s
  timeout: 5s
  retries: 3
```

---

## 2. Audit Logging Architecture

Every security-sensitive operation is logged immutably to the `audit_logs` table via `log_audit()` in `apps/api/app/api/deps.py`:

```python
def log_audit(db: Session, user: Optional[User], action: str, resource_type: str, resource_id: str, details: dict):
    entry = AuditLog(
        user_id=user.id if user else None,
        user_email=user.email if user else None,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details,
    )
    db.add(entry)
    db.commit()
```

### Audited Actions Catalog:
- `USER_LOGIN` / `USER_REGISTER`
- `PUMP_CREATE` / `PUMP_UPDATE` / `PUMP_DELETE`
- `BASELINE_APPROVE` / `BASELINE_RECALIBRATE`
- `INSPECTION_UPLOAD`
- `WORK_ORDER_CREATE` / `WORK_ORDER_ASSIGN` / `WORK_ORDER_COMPLETE` / `WORK_ORDER_VERIFY`
- `PRIORITY_WEIGHTS_UPDATE`
