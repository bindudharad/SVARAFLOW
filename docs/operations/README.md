# Operations & User Documentation Index — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## Operations Manuals & Role Guides

This directory contains role-specific user manuals, operational procedures, security guidelines, and maintenance protocols for deploying and operating SVARAFLOW in community and municipal water networks.

| Document | Focus Role / Topic | Key Contents |
|---|---|---|
| [USER_GUIDE.md](USER_GUIDE.md) | Universal Operational Guide | General application navigation, dashboard widgets, status definitions, search and filtering. |
| [FIELD_TECHNICIAN_GUIDE.md](FIELD_TECHNICIAN_GUIDE.md) | Field Technicians | Standardized capture protocols, safety rules, casing placement, submitting physical repair logs. |
| [OPERATOR_GUIDE.md](OPERATOR_GUIDE.md) | Control Room Operators | Prioritizing dispatch, monitoring the priority queue, generating work orders, exporting CSVs. |
| [MAINTENANCE_LEAD_GUIDE.md](MAINTENANCE_LEAD_GUIDE.md) | Maintenance Leads & Engineers | Reviewing baseline recordings, approving baseline versions, post-repair Before/After verification. |
| [ADMIN_GUIDE.md](ADMIN_GUIDE.md) | System Administrators | User provisioning, role permissions, priority weight tuning, viewing audit logs. |
| [OFFLINE_SYNCHRONIZATION.md](OFFLINE_SYNCHRONIZATION.md) | Offline Protocols | IndexedDB queue operations, resolving retry failures, manual flush triggers. |
| [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md) | Database & Storage Ops | SQLite/Postgres dump procedures, audio storage synchronization, disaster recovery steps. |
| [SECURITY_AND_PRIVACY.md](SECURITY_AND_PRIVACY.md) | Security & Compliance | JWT token security, RBAC enforcement, data minimization, environmental audio privacy. |
| [MONITORING_AND_LOGGING.md](MONITORING_AND_LOGGING.md) | Health & Observability | `/health` endpoint, Uvicorn logging, audit trail querying, server metrics. |
