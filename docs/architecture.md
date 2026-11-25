# SVARAFLOW System Architecture

## Overview
SVARAFLOW is a modular monorepo combining a **Next.js (TypeScript/Tailwind)** PWA frontend with a **FastAPI (Python)** backend, **Librosa + Scikit-learn** acoustic intelligence pipeline, and **PostgreSQL** persistence.

```mermaid
flowchart LR
    Field["Field Technician (Smartphone PWA + IndexedDB)"] -->|"HTTPS / Multipart Audio + Idempotency Key"| API["FastAPI REST API & RBAC"]
    API --> Storage["Storage Abstraction (Local Disk / S3-ready)"]
    API --> Audio["Librosa Audio Pipeline (Quality + 38 Features + Spectrogram)"]
    Audio --> ML["Per-Pump Isolation Forest & Z-Score Screening"]
    ML --> Priority["Community-Impact Priority Engine"]
    Priority --> DB[("PostgreSQL (17 Tables)")]
    API --> DB
    Operator["System Operator / Maintenance Lead"] -->|"Next.js Dashboard"| API
```

## Operational Cycle
```mermaid
flowchart LR
    R["1. Record"] --> Q["2. Quality Check"]
    Q --> P["3. Process Audio"]
    P --> B["4. Compare Baseline"]
    B --> A["5. Detect Anomaly"]
    A --> PR["6. Prioritize"]
    PR --> W["7. Create Work Order"]
    W --> V["8. Verify Repair"]
```
