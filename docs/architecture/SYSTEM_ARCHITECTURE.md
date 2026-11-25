# System Architecture Specification — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** Codebase, Docker Compose, FastAPI Routers, Next.js App Router  

---

## 1. High-Level Architectural Topology

SVARAFLOW is architected as an offline-first, dual-sensor, micro-monorepo web application designed for high operational reliability in resource-constrained municipal environments.

```mermaid
graph TD
    subgraph ClientLayer [Client Presentation Layer - Next.js 15 PWA]
        UI[Neumorphic Tailwind UI]
        Sensors[HTML5 MediaRecorder & DeviceMotionEvent]
        Queue[IndexedDB Offline Queue]
        Player[WaveSurfer & Canvas Spectrogram / FFT]
    end

    subgraph APILayer [API & Orchestration Layer - FastAPI]
        Auth[JWT Security & RBAC Middleware]
        AssetRouter[Asset Registry Service]
        InspRouter[Inspection & Upload Service]
        OpRouter[Work Order & Priority Dispatch]
    end

    subgraph SignalLayer [Signal Processing & AI/ML Core]
        AudioPipe[Librosa Audio Pipeline - 38 Features]
        VibPipe[SciPy Vibration Pipeline - 12 Features]
        ISOModel[Asset-Specific Isolation Forest]
        Fusion[Hybrid Sensor Fusion Engine]
        PriorityEng[5-Factor Community Priority Engine]
    end

    subgraph PersistenceLayer [Data & Storage Layer]
        DB[(PostgreSQL / SQLite Database)]
        Storage[Local File Storage / S3 Provider]
    end

    Sensors -->|Capture Stream| Queue
    Queue -->|HTTPS / Multipart Form| InspRouter
    UI -->|REST / JSON| APILayer
    InspRouter --> AudioPipe & VibPipe
    AudioPipe & VibPipe --> ISOModel & Fusion
    Fusion --> PriorityEng
    APILayer --> DB
    AudioPipe --> Storage
    DB --> UI
```

---

## 2. Layered Architecture Principles

### Layer 1: Client Presentation Layer (`apps/web`)
- **Technology:** Next.js 15.1 (App Router), React 19, TypeScript 5.7, Tailwind CSS 3.4.
- **Design Tokens:** Neumorphic design system with soft dual-layer drop shadows (`.neu-card`), pressed tactile insets (`.neu-inset`), and interactive 3D WebGL orbital parallax.
- **Sensor Drivers:** Browser-native `navigator.mediaDevices.getUserMedia` for microphone audio and `window.addEventListener('devicemotion')` for 3-axis accelerometer vibration.
- **Offline Durability:** Client-side IndexedDB database (`svaraflow_offline_db`) caching un-synced captures with automatic background flushing.

### Layer 2: API & Business Logic Layer (`apps/api`)
- **Technology:** Python 3.10+, FastAPI 0.115, Pydantic v2, Starlette.
- **REST Endpoints:** Modular routers mounted under `/api`:
  - `/api/auth` — JWT authentication, user registration, role queries.
  - `/api/assets` — Pump asset registry, technical specifications, baseline management.
  - `/api/inspections` & `/api/audio` — Inspection capture upload, quality evaluation, audio streaming.
  - `/api/work-orders` & `/api/priority-queue` — Operations triage, work order dispatch, Before/After verification.
- **Security:** Stateless bearer JWT token validation, BCrypt password hashing, and role-based dependency injection guards (`require_roles`).

### Layer 3: Signal Processing & AI/ML Engine
- **Audio Core (`app/audio/pipeline.py`):** Librosa, NumPy, SciPy, SoundFile. Converts arbitrary browser audio uploads into standardized 22,050 Hz 16-bit PCM mono WAVs, computes signal quality metrics, and extracts 38 statistical and spectral features.
- **Vibration Core (`app/vibration/pipeline.py`):** Detrends DC gravity acceleration, calculates temporal RMS and crest factors, and executes real FFT analysis up to 100 Hz.
- **Machine Learning Core (`app/ml/`):** Trains asset-specific scikit-learn `IsolationForest` models on approved baseline vectors; executes hybrid fusion combining acoustic and vibration deviations.
- **Priority Engine (`app/priority/engine.py`):** Evaluates multi-criteria community urgency (0–100) weighting anomaly severity, population dependency, and water storage buffer deficit.

### Layer 4: Persistence & Storage Layer
- **Relational Database:** 17 SQLAlchemy 2.0 ORM models. Supports production PostgreSQL 16 via Docker, with automated development fallback to zero-dependency SQLite (`svaraflow.db`).
- **Audio Storage Provider (`app/services/storage.py`):** Abstract storage interface (`StorageProvider`) supporting both local filesystem storage (`LocalStorageProvider`) and enterprise object storage (AWS S3 / MinIO).
