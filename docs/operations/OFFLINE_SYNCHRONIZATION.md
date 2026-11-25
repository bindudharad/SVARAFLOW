# Offline Synchronization & Edge Resiliency — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/web/lib/offlineQueue.ts`  

---

## 1. Offline Architecture & Storage Design

Rural water pumps are frequently located in low-connectivity valleys, forests, or underground basement vaults. SVARAFLOW guarantees full capture functionality when disconnected from the internet.

```mermaid
sequenceDiagram
    autonumber
    actor Tech as Field Technician
    participant PWA as Next.js Web App
    participant IDB as IndexedDB (Browser Store)
    participant API as FastAPI Backend

    Tech->>PWA: Captures 10s audio & vibration at remote pump
    PWA->>PWA: Detects navigator.onLine == false
    PWA->>IDB: Enqueue OfflineRecordingItem with unique UUID
    IDB-->>PWA: Confirm item stored locally
    PWA->>Tech: Banner: "Offline capture stored safely. Will sync on reconnect."
    
    Note over PWA,API: Technician drives back to cellular coverage
    PWA->>PWA: Fires window 'online' event
    PWA->>IDB: Read all PENDING / RETRY REQUIRED items
    loop For each queued inspection
        PWA->>API: POST /api/audio/upload with idempotency_key
        API-->>PWA: 201 Created (InspectionOut)
        PWA->>IDB: Update status -> UPLOADED
    end
    PWA->>Tech: Topbar status pill updates to ONLINE (0 pending)
```

---

## 2. The `OfflineRecordingItem` Data Contract

Every record enqueued into IndexedDB (`svaraflow_offline_db` $\rightarrow$ `recording_queue`) encapsulates:

```typescript
export interface OfflineRecordingItem {
  id: string; // client-generated idempotency key
  pump_id: number;
  pump_label: string;
  operating_state: string;
  recording_distance_m: number;
  recording_orientation: string;
  device_info: string;
  notes: string;
  is_post_repair: boolean;
  work_order_id?: number;
  filename: string;
  mime_type: string;
  blob: Blob; // raw recorded audio binary
  vibration_data?: Array<{ t: number; x: number; y: number; z: number }>;
  status: "PENDING" | "UPLOADING" | "UPLOADED" | "FAILED" | "RETRY REQUIRED";
  retry_count: number;
  last_error?: string;
  created_at: string;
  server_inspection_id?: number;
}
```

---

## 3. De-Duplication & Idempotency Guarantee

If an upload request is successfully processed by the server, but the network connection drops before the client receives the `HTTP 201 Created` acknowledgment:
1. The client marks the item as `RETRY REQUIRED`.
2. Upon reconnecting, the client resubmits the item with the identical `idempotency_key`.
3. The FastAPI route controller checks:
   ```python
   if idempotency_key:
       existing = db.query(Inspection).filter(Inspection.idempotency_key == idempotency_key).first()
       if existing:
           return existing  # Return existing inspection without duplicate DB insertion
   ```
4. This completely eliminates duplicate inspection entries, double-scoring, and corrupted timeline charts.
