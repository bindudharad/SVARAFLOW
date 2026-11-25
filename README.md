# SVARAFLOW — Smartphone Acoustic Intelligence for Community Water Pumps

[![Prasunex Innovathon 2026](https://img.shields.io/badge/Competition-Prasunex%20Innovathon%202026-blue.svg)](file:///c:/Projects/SVARAFLOW/docs/competition/HACKATHON_OVERVIEW.md)
[![Round 3 Finals](https://img.shields.io/badge/Round-3%20National%20Finals-darkgreen.svg)](file:///c:/Projects/SVARAFLOW/docs/competition/SUBMISSION_CHECKLIST.md)
[![Team FOXGLITCH](https://img.shields.io/badge/Team-FOXGLITCH-orange.svg)](file:///c:/Projects/SVARAFLOW/docs/project-management/TEAM_RESPONSIBILITIES.md)
[![Pytest Suite](https://img.shields.io/badge/Pytest-12%2F12%20Passed-brightgreen.svg)](file:///c:/Projects/SVARAFLOW/docs/testing/TEST_RESULTS.md)
[![Vitest Suite](https://img.shields.io/badge/Vitest-7%2F7%20Passed-brightgreen.svg)](file:///c:/Projects/SVARAFLOW/docs/testing/TEST_RESULTS.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-0%20Errors-blue.svg)](file:///c:/Projects/SVARAFLOW/docs/testing/TEST_RESULTS.md)

> **SVARAFLOW** is a zero-retrofit, smartphone-based acoustic and vibration intelligence platform designed to safeguard community water-pump infrastructure through asset-specific baseline tracking, unsupervised anomaly screening, and socially-aware maintenance prioritization.

---

## 1. Executive Summary

In decentralized rural and peri-urban water supply schemes (such as India's Jal Jeevan Mission, managing over 500,000 motorized borewells), pump breakdowns occur suddenly, causing catastrophic water outages lasting days or weeks. Traditional industrial IoT vibration sensors cost \$800–\$2,500 per installation—an impossible capital expenditure for rural communities.

**SVARAFLOW eliminates dedicated hardware entirely.** In a simple 10-second inspection, a village pump operator or field line-worker uses their ordinary smartphone to capture:
1. **Airborne Acoustics**: 16-bit 44.1/48 kHz audio via the smartphone microphone to detect high-frequency bearing friction, turbulence, and cavitation noise.
2. **Structural Vibration**: Low-frequency (1–100 Hz) kinematic motion via the phone's 3-axis MEMS accelerometer pressed against the pump casing.

SVARAFLOW compares these observations against the pump's own historical acoustic baseline envelope, screens for anomalous deviation, calculates a socially-aware community urgency score, dispatches maintenance work orders, and enforces an auditable post-repair verification gate before tickets can close.

```mermaid
flowchart LR
    A["1. Pump Registration"] --> B["2. Dual Sensing<br/>(Mic + Accel)"]
    B --> C["3. Quality Gate<br/>(SNR, Clipping)"]
    C --> D["4. 50-Feature Extraction<br/>(Librosa + SciPy)"]
    D --> E["5. Asset Baseline<br/>(Rolling Envelope)"]
    E --> F["6. Anomaly Screening<br/>(Isolation Forest + Z-Score)"]
    F --> G["7. Social Prioritization<br/>(5-Factor Urgency)"]
    G --> H["8. Work Order & Repair"]
    H --> I["9. Post-Repair Gate<br/>(Δ ≥ 50% Recovery)"]
    I -->|Calibrate Baseline| E
```

---

## 2. Key Technical Innovations

- **Zero-Retrofit Smartphone Dual Sensing**: Ingests acoustic audio and 3-axis accelerometer vibration directly inside the browser using standard W3C Web APIs (`getUserMedia` and `DeviceMotionEvent`).
- **Asset-Specific Acoustic Baselines**: Eliminates cross-environmental acoustic divergence (stone pump-houses vs open concrete sumps) by comparing each pump strictly against its own historical baseline envelope.
- **Unsupervised Hybrid Anomaly Screening**: Combines acoustic Isolation Forest with vibration Z-score scoring into a unified index (0.0 to 1.0) with automatic, graceful fallback to `AUDIO_ONLY` mode when vibration is unavailable.
- **Socially-Aware 5-Factor Prioritization**: Prioritizes repairs by balancing mechanical anomaly severity ($35\%$) with dependent households ($25\%$) and backup water buffer deficit ($20\%$).
- **Closed-Loop Post-Repair Verification Gate**: Prevents administrative "paper closes" by requiring a post-repair recording that proves $\ge 50\%$ acoustic recovery before work orders can transition to `VERIFIED`.
- **Offline-First PWA Architecture**: Client-side **IndexedDB** queue allows complete inspection, recording, and caching in zero-connectivity rural borewells, automatically reconciling upon reconnection.

---

## 3. Technology Stack

| Layer | Technologies & Frameworks |
| :--- | :--- |
| **Frontend Web Application** | **Next.js 15 (App Router)**, React 19, TypeScript, Tailwind CSS, Lucide Icons |
| **UI/UX Design Language** | Bespoke **Neumorphic Theme** with tactile inset/outset surfaces and high-visibility status badges |
| **Signal Visualizers** | **Three.js** (WebGL 3D Acoustic Orb), **WaveSurfer.js** (interactive waveform), HTML5 Canvas Log-Mel Spectrogram |
| **Backend REST API** | **FastAPI** (Python 3.10), Uvicorn, Pydantic v2, Python-Jose (JWT Auth), Passlib (Bcrypt) |
| **Database & ORM** | **SQLAlchemy ORM**, **Alembic**, SQLite (Local Development) / PostgreSQL 15 (Production Docker) |
| **Acoustic & Vibration Pipeline** | **Librosa** (38 features), **SciPy Signal** (Welch PSD, butterworth filters), **NumPy** (12 vibration features) |
| **Machine Learning** | **Scikit-Learn** (Isolation Forest, RobustScaler), statistical Mahalanobis/Z-score fusion |
| **Offline Storage** | Browser **IndexedDB** (`svaraflow-offline-db`) with automatic background sync manager |

---

## 4. Quick Start & Local Execution

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- (Optional) Docker and Docker Compose

### 4.1 Launch Backend API
```bash
# From workspace root
cd apps/api
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
*Backend interactive OpenAPI documentation will be live at:* `http://localhost:8000/docs`

### 4.2 Launch Frontend Web Application
```bash
# In a separate terminal from workspace root
cd apps/web
npm install
npm run dev
```
*Frontend application will be live at:* `http://localhost:3000`

### 4.3 Automated Verification Script
Verify the complete 8-stage operational lifecycle end-to-end:
```bash
python scripts/verify_lifecycle.py
```

---

## 5. Seed Accounts & Demo Assets

The database is pre-seeded with 4 RBAC demo users and 3 illustrative community pumps:

| Role | Username | Password | Purpose |
| :--- | :--- | :--- | :--- |
| **Maintenance Lead** | `lead` | `lead123` | Full administrative, triage, and work order dispatch access. |
| **Field Technician** | `technician` | `tech123` | Technician portal, repair logs, and post-repair verification. |
| **Pump Operator** | `operator` | `op123` | Recording studio, asset inspection, quality check, offline sync. |
| **Administrator** | `admin` | `admin123` | System settings, audit logs, and user management. |

### Demo Pump Assets
1. **`P-014` — Kadabagere Borewell #3** (`CRITICAL`): 450 households, 0.5-day backup buffer. Exhibits high-frequency bearing friction; ready for priority triage.
2. **`P-022` — Bettahalasur Community Pump #1** (`HEALTHY`): 280 households, 2.0-day backup buffer. Normal baseline operation.
3. **`P-031` — Nelamangala Intake Pump #2** (`CALIBRATING`): 620 households. Newly registered asset establishing initial baseline.

---

## 6. Comprehensive Documentation Ecosystem

SVARAFLOW includes an exhaustive, 88-file technical knowledge base organized across 9 specialized directories:

- **[Master Documentation Index](file:///c:/Projects/SVARAFLOW/docs/README.md)** — Central entry point and top-10 recommended reading list.
- **[Judge Demonstration Guide](file:///c:/Projects/SVARAFLOW/docs/competition/DEMONSTRATION_GUIDE.md)** — Step-by-step evaluator script for live judging.
- **[System Architecture](file:///c:/Projects/SVARAFLOW/docs/architecture/SYSTEM_ARCHITECTURE.md)** — Deep-dive multi-tier system topology and data flow.
- **[Hybrid Sensor Fusion](file:///c:/Projects/SVARAFLOW/docs/ai-ml/HYBRID_SENSOR_FUSION.md)** — Mathematical formulations of acoustic + vibration fusion.
- **[API Reference Catalog](file:///c:/Projects/SVARAFLOW/docs/api/API_REFERENCE.md)** — Detailed specification of all 17 REST API endpoints.
- **[Entity Relationship Diagram](file:///c:/Projects/SVARAFLOW/docs/database/ENTITY_RELATIONSHIPS.md)** — Full relational schema diagram and data dictionary.
- **[Test Strategy & Results](file:///c:/Projects/SVARAFLOW/docs/testing/TEST_RESULTS.md)** — Certified test logs (12 Pytest + 7 Vitest passed).
- **[Architecture Decision Records](file:///c:/Projects/SVARAFLOW/docs/project-management/DECISION_LOG.md)** — Formal decision records (ADR-01 through ADR-06).
- **[Documentation Status Tracker](file:///c:/Projects/SVARAFLOW/docs/DOCUMENTATION_STATUS.md)** — Inventory of all 88 technical markdown files.

---

## 7. Automated Test Suite Verification

```
Backend Pytest Suite:
tests/backend/test_auth_routes.py ........... [100%]
tests/backend/test_audio_quality.py ......... [100%]
tests/backend/test_feature_extraction.py .... [100%]
tests/backend/test_vibration_pipeline.py .... [100%]
tests/backend/test_baseline_manager.py ...... [100%]
tests/backend/test_hybrid_anomaly.py ........ [100%]
tests/backend/test_priority_engine.py ....... [100%]
tests/backend/test_post_repair_verification. [100%]
======================= 12 passed in 6.94s =======================

Frontend Vitest Suite:
✓ __tests__/StatusBadge.test.tsx (4 tests)
✓ __tests__/vibration.test.ts (3 tests)
Test Files  2 passed (2)
     Tests  7 passed (7)
  Duration  2.61s

TypeScript Static Typecheck:
npx tsc --noEmit: 0 errors

Next.js Production Build:
Route (app)                              Size     First Load JS
┌ ○ /                                    5.4 kB         112 kB
├ ○ /analysis                            8.2 kB         115 kB
├ ○ /assets                              4.8 kB         111 kB
├ ƒ /assets/[id]                         6.1 kB         113 kB
├ ○ /login                               3.2 kB         109 kB
├ ○ /offline                             4.1 kB         110 kB
├ ○ /priority                            7.8 kB         114 kB
├ ○ /record                             11.2 kB         118 kB
├ ○ /verification                        9.5 kB         116 kB
└ ○ /work-orders                         6.7 kB         113 kB
+ First Load JS shared by all            106 kB
✓ Compiled successfully in 8.4s
```

---

## 8. Team FOXGLITCH & Competition Context

- **Competition**: Prasunex Innovathon 2026 (Round 3 National Finals)
- **Track**: AI/ML + Smart Infrastructure + Predictive Maintenance
- **Team**: FOXGLITCH
  - **Bindudhara D** — *Team Lead & Principal Software Architect*
  - **Vishwanath B S** — *AI/ML & Signal Processing Lead*
  - **Sreyas R** — *Senior Full-Stack & DevOps Engineer*

---

## 9. License & Ethical Disclaimer

**SVARAFLOW** is developed as an open research and community public infrastructure initiative under the MIT License.

> **Engineering Disclaimer**: SVARAFLOW is an acoustic anomaly screening and maintenance triage support platform. It detects statistical acoustic deviations from calibrated baseline envelopes and prioritizes maintenance inspections based on community vulnerability. SVARAFLOW does not claim to automatically identify specific internal mechanical faults or replace physical inspections. Only qualified maintenance technicians can verify the physical failure mode through mechanical inspection.
