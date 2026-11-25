# API Documentation Index — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against FastAPI Routers  
**Last Updated:** 2026-11-25  

---

## REST API Documentation Series

All API routes are mounted under `/api` and documented interactively via OpenAPI / Swagger UI at `http://localhost:8000/api/docs`.

| Document | Focus Module | Route Prefix | Key Endpoints |
|---|---|---|---|
| [API_REFERENCE.md](API_REFERENCE.md) | Comprehensive API Reference | All | Complete tabular catalog of all 24 endpoints, methods, and role requirements. |
| [AUTHENTICATION_API.md](AUTHENTICATION_API.md) | Auth & User Management | `/api/auth`, `/api/users` | Login, registration, token refresh, current user profile, role queries. |
| [ASSET_API.md](ASSET_API.md) | Pump Asset Registry | `/api/assets` | Pump CRUD, baseline query, baseline version approvals, recalibration flags. |
| [AUDIO_API.md](AUDIO_API.md) | Audio & Vibration Ingestion | `/api/audio`, `/api/inspections` | Multipart capture upload, inspection queries, processed audio streaming. |
| [ANOMALY_API.md](ANOMALY_API.md) | Anomaly & Triage | `/api/anomalies`, `/api/priority-queue` | Anomaly event list, priority queue ranking, priority assessment details. |
| [WORK_ORDER_API.md](WORK_ORDER_API.md) | Work Orders & Verification | `/api/work-orders` | Work order CRUD, technician assignment, physical repair logs, Before/After comparison. |
| [ERROR_HANDLING.md](ERROR_HANDLING.md) | Error Protocols & HTTP Statuses | All | Standardized JSON error response schemas, validation errors, and recovery codes. |
