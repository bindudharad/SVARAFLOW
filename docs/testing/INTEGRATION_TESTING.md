# Integration Testing — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. API & Database Integration Harness

Integration tests use FastAPI's `TestClient` (backed by HTTPX) to test full HTTP request-response cycles against live SQLAlchemy database sessions.

```mermaid
sequenceDiagram
    participant Test as Test Runner
    participant Client as TestClient(app)
    participant Auth as Auth Router
    participant Asset as Asset Router
    participant Insp as Inspection Router
    participant DB as SQLite / PostgreSQL

    Test->>Client: POST /api/auth/login
    Client->>Auth: Validate Credentials
    Auth-->>Test: 200 OK + JWT Token

    Test->>Client: GET /api/assets (with Bearer Token)
    Client->>Asset: Query Active Assets
    Asset->>DB: SELECT * FROM pump_assets
    DB-->>Asset: Return Rows
    Asset-->>Test: 200 OK (3 Pump Assets)

    Test->>Client: GET /api/priority-queue
    Client->>DB: Query Assets & Anomaly Events
    Client-->>Test: 200 OK (Ranked Queue P-014 at #1)
```

---

## 2. Verified Integration Scenarios

1. **Authentication Flow:** Successful login returns JWT; requests without token return `401 Unauthorized`; requests with technician token attempting to delete assets return `403 Forbidden`.
2. **Dual-Modality Multipart Upload:** `POST /api/audio/upload` ingests binary audio and JSON vibration, successfully triggers `process_audio_file` and `process_vibration_samples`, and writes 5 interlinked rows in a single atomic database transaction.
3. **Priority Queue Sorting:** Confirms that `GET /api/priority-queue` dynamically queries the latest anomaly scores, calculates social weights, and returns pumps in strictly descending order of priority score.
