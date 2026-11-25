# SVARAFLOW — Acoustic Intelligence for Community Water Pumps

**Team FOXGLITCH | Prasunex Innovathon 2026 | Round 3**

SVARAFLOW is a smartphone-based acoustic anomaly-screening and maintenance-prioritization platform designed specifically for community water pumps. It captures pump audio recordings via ordinary field smartphones, compares each recording against **that specific pump's own historical acoustic baseline**, combines acoustic deviation trends with community service dependency, and guides maintenance teams through a closed-loop repair verification workflow.

> **Important Distinction:** SVARAFLOW is an anomaly-screening and maintenance-support system. It does **not** automatically diagnose specific mechanical faults or guarantee advance failure prediction. Only qualified technicians can confirm physical causes on site.

---

## Visual Design & Interaction Prototype
SVARAFLOW's interface is built on the approved **soft-neumorphic design language** (`svaraflow_dashboard.html`), featuring:
- **Surface & Depth**: Tactile raised and inset surfaces on a clean `#e9eef5` light-slate canvas.
- **Deep Navy Typography**: Clear, accessible hierarchy with `Manrope` for display and `DM Sans` for body.
- **Interactive 3D Acoustic Sculpture**: Floating orbital visualization with real-time cursor tilt parallax and ambient glow.
- **Semantic Accents**: Deep blue (`#5278ed`) interaction, mint (`#53bba9`) stability, amber (`#d99a4b`) monitoring, and red (`#d76c70`) high-priority flags.
- **Fully Responsive**: Adapts seamlessly from desktop monitoring stations to field smartphones.

---

## Problem Statement
Community water pumps frequently suffer unplanned downtime, leaving hundreds of households without drinking water. Dedicated industrial vibration or SCADA sensors are too expensive for widespread rural and peri-urban deployment, while routine manual checks miss developing acoustic changes.

## Proposed Solution
Field technicians capture standardized ~10-second pump recordings using ordinary smartphones. SVARAFLOW decodes the audio, verifies recording quality, extracts 38 acoustic features with Librosa, screens against asset-specific baselines using an Isolation Forest, and prioritizes work orders by community impact.

---

## Operational Workflow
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

1. **Record**: Field technician captures audio with smartphone microphone or uploads a file.
2. **Quality Check**: Quality gate verifies duration, clipping, silence, and SNR.
3. **Process Audio**: Mono conversion, 22.05 kHz resampling, 35 Hz high-pass filter, 38 acoustic features.
4. **Compare Baseline**: Compares features against technician-approved baseline recordings for that specific pump.
5. **Detect Anomaly**: Isolation Forest generates screening score (0–100) and explainable feature deviations.
6. **Prioritize**: Transparent community-impact engine ranks assets by acoustic severity, households, and backup storage.
7. **Create Work Order**: Operator dispatches technician with physical inspection checklist.
8. **Verify Repair**: Post-repair audio recording produces before-and-after waveform, spectrogram, and feature delta comparisons.

---

## Architecture Diagram
```mermaid
flowchart LR
    Field["Field Smartphone PWA (Next.js + IndexedDB)"] -->|"Audio + Idempotency Key"| API["FastAPI Backend & RBAC"]
    API --> Storage["Storage Abstraction (Local Disk / S3-ready)"]
    API --> Audio["Librosa Audio Pipeline"]
    Audio --> ML["Per-Pump Isolation Forest"]
    ML --> Priority["Community-Impact Priority Engine"]
    Priority --> DB[("PostgreSQL (17 Tables)")]
    API --> DB
    Operator["System Operator / Maintenance Lead"] -->|"Neumorphic Dashboard"| API
```

---

## Key Features & Modules
- **4-Role RBAC & JWT Authentication**: Field Technician, System Operator, Maintenance Lead, Administrator.
- **Community Pump Registry (`/assets`)**: Tracks GPS, pump type, households dependent, backup storage hours, and 6-tab asset view (`/assets/[id]`).
- **Smartphone Audio Capture & Offline PWA (`/record`)**: 10-second standardized protocol, microphone capture + upload, and IndexedDB queue with idempotency keys.
- **Real Audio Processing Pipeline**: Librosa, NumPy, SciPy, SoundFile. Generates downsampled waveforms, Log-Mel spectrograms, and 38 features.
- **Asset-Specific Acoustic Baselines**: No universal template. Each pump trains an Isolation Forest model once 5 approved baseline samples exist.
- **Explainable Anomaly Screening (`/anomalies`)**: Z-score feature deviations, mild (42) and significant (65) thresholds, and safeguards preventing false labels on bad audio.
- **Community-Impact Priority Engine (`/priority`)**: Configurable demonstration weights (35% anomaly, 25% households, 20% backup buffer, 10% repeat history, 10% technician context).
- **Maintenance Work Orders & Verification (`/work-orders`)**: Physical inspection root-cause entry, technician signoff, and side-by-side before/after waveform/spectrogram verification.
- **Operational Analytics & Settings (`/analytics`, `/settings`)**: Status distributions, fleet anomaly trajectory, user role management, and audit logs.

---

## Technology Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS, Recharts, WaveSurfer.js, IndexedDB, PWA Manifest.
- **Backend**: Python 3.10+, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, PyJWT, Passlib.
- **AI/ML & Audio**: Librosa, NumPy, SciPy, SoundFile, Pydub, Scikit-learn (`IsolationForest`, `StandardScaler`).
- **Database & Infra**: PostgreSQL 16, Docker Compose, Pytest, Vitest.

---

## Repository Structure
```text
SVARAFLOW/
├── apps/
│   ├── api/            # FastAPI backend, audio pipeline, ML, priority engine, Alembic
│   │   ├── app/
│   │   │   ├── api/routes/   # auth.py, assets.py, inspections.py, operations.py
│   │   │   ├── audio/        # pipeline.py (Librosa audio preprocessing & features)
│   │   │   ├── ml/           # anomaly.py (Isolation Forest & baseline calibration)
│   │   │   ├── priority/     # engine.py (Community impact prioritization)
│   │   │   └── models/       # models.py (17 SQLAlchemy tables)
│   │   ├── migrations/       # Alembic database migration environment
│   │   └── requirements.txt
│   └── web/            # Next.js App Router frontend, PWA, IndexedDB offline queue
│       ├── app/        # 11 routes with soft-neumorphic design
│       ├── components/ # AppShell, AcousticOrb3D, StatusBadge, WaveformAndSpectrogram
│       ├── lib/        # types.ts, offlineQueue.ts
│       └── services/   # api.ts (backend REST client)
├── infrastructure/     # docker-compose.yml (PostgreSQL + API)
├── docs/               # Architecture, database schema, API, ML pipeline, user guide, status
├── scripts/            # seed_demo_data.py (Seeded demo users and synthetic WAV pumps)
├── tests/              # Backend (pytest) & Frontend (vitest) test suites
├── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

---

## Installation & Startup Instructions

### 1. Environment Setup
Copy [.env.example](.env.example) to `.env`:
```bash
cp .env.example .env
```

### 2. Start PostgreSQL Database
```bash
docker compose -f infrastructure/docker-compose.yml up -d postgres
```

### 3. Backend Setup & Startup
```bash
cd apps/api
python -m venv .venv
# On Windows:
.\.venv\Scripts\Activate.ps1
# On Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
Interactive API documentation: `http://localhost:8000/api/docs`.

### 4. Seed Demonstration Data
From the repository root (`c:\Projects\SVARAFLOW`), with `.venv` active:
```bash
python scripts/seed_demo_data.py
```

### 5. Frontend Setup & Startup
```bash
cd apps/web
npm install
npm run dev
```
Open `http://localhost:3000`.

---

## Demo Accounts (Seeded)
All demonstration accounts use password `DemoUser123!`:
- **Field Technician**: `tech@svaraflow.demo`
- **System Operator**: `operator@svaraflow.demo`
- **Maintenance Lead**: `lead@svaraflow.demo`
- **Administrator**: `admin@svaraflow.demo`

Demonstration pump assets (`P-014`, `P-022`, `P-031`) are clearly labelled with the `SIMULATED DEMO` badge.

---

## Team FOXGLITCH
Built for **Prasunex Innovathon 2026 | Round 3**  
*Category: AI/ML + Smart Infrastructure + Predictive Maintenance*
