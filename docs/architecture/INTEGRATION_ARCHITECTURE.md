# Integration Architecture & API Contracts — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/schemas/schemas.py`, `apps/web/services/api.ts`  

---

## 1. Inter-Module Integration Topology

SVARAFLOW enforces decoupled integration contracts between the Next.js frontend, FastAPI backend, signal processing workers, and database:

```mermaid
graph LR
    subgraph Frontend [Next.js Client]
        PWA[Web App / PWA]
        IndexedDB[IndexedDB Store]
    end

    subgraph Boundary [REST / HTTPS Gateway]
        CORS[CORS Guard]
        JWTAuth[Bearer Token Auth]
    end

    subgraph Backend [FastAPI Application]
        Routes[Route Controllers]
        Pydantic[Pydantic v2 Serialization]
    end

    subgraph Services [Execution Services]
        Librosa[Librosa / SciPy Core]
        Storage[Storage Provider]
        SQLA[SQLAlchemy ORM]
    end

    PWA -->|JSON / Multipart| CORS
    IndexedDB -.->|Offline Sync Payload| CORS
    CORS --> JWTAuth --> Routes
    Routes --> Pydantic
    Pydantic --> Librosa & Storage & SQLA
```

---

## 2. API Contract Standards

1. **Protocol:** REST over HTTPS (HTTP/1.1 and HTTP/2 supported).
2. **Standard Payload Format:** `application/json; charset=utf-8` for standard commands; `multipart/form-data` for audio file uploads.
3. **Authentication Header:** Standard RFC 6750 bearer tokens:
   ```http
   Authorization: Bearer <jwt_access_token>
   ```
4. **Idempotency Header:** All inspection and repair submissions accept an `idempotency_key` field to guarantee that duplicate network submissions resulting from offline queue synchronization do not produce duplicate database records.

---

## 3. Core Contract Schemas (Pydantic v2)

### Inspection Upload Multipart Contract
- **Endpoint:** `POST /api/audio/upload`
- **Fields:**
  - `file`: Binary audio stream (`.wav`, `.webm`, `.mp3`, `.m4a`).
  - `pump_id`: Integer foreign key pointing to `pump_assets.id`.
  - `operating_state`: String (`RUNNING_NORMAL`, `RUNNING_UNDER_LOAD`, `IDLE`, `STOPPED`).
  - `recording_distance_m`: Float (default 1.0 meter).
  - `recording_orientation`: String (e.g., "Front casing").
  - `vibration_data`: Optional JSON string serialized array of samples:
    ```json
    [
      {"t": 1764120000.12, "x": 0.42, "y": 0.28, "z": 9.78},
      {"t": 1764120000.14, "x": 0.45, "y": 0.31, "z": 9.82}
    ]
    ```
  - `idempotency_key`: Optional client UUID.
  - `is_post_repair`: Boolean flag.
  - `work_order_id`: Optional Integer foreign key.

### Priority Queue Item Response Contract
```json
{
  "pump_id": 1,
  "pump_code": "P-014",
  "pump_name": "North Hamlet Borewell Booster (Demo)",
  "location": "Ward 2 — North Hamlet",
  "operating_state": "RUNNING_NORMAL",
  "households_dependent": 380,
  "has_backup_storage": false,
  "storage_buffer_hours": 0.0,
  "priority_score": 88.5,
  "priority_level": "HIGH PRIORITY",
  "latest_anomaly_score": 0.839,
  "anomaly_category": "SIGNIFICANT_DEVIATION",
  "recommended_action": "Priority physical inspection required"
}
```
