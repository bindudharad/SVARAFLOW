# Judge Demonstration Guide — SVARAFLOW

## Prasunex Innovathon 2026 | National Finals Live Evaluation Guide

This document provides competition judges, evaluators, and reviewers with a structured, step-by-step walkthrough script for evaluating the live, fully functional **SVARAFLOW** MVP application.

---

## 1. Quick Environment Setup & Pre-Flight Check

SVARAFLOW is completely implemented and tested. To launch both the backend API and frontend web application locally:

### Option A: Standard Local Execution
1. **Launch the Backend API**:
   ```bash
   # From repository root
   cd apps/api
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   *Backend interactive OpenAPI documentation will be available at:* `http://localhost:8000/docs`

2. **Launch the Frontend Application**:
   ```bash
   # From repository root in a separate terminal
   cd apps/web
   npm run dev
   ```
   *Frontend web application will be available at:* `http://localhost:3000`

### Option B: Automated Lifecycle Verification Script
To instantly verify the entire 8-stage operational lifecycle end-to-end via script:
```bash
python scripts/verify_lifecycle.py
```
*(Executes asset lookup, dual-modality ingestion, quality check, feature extraction, anomaly screening, priority calculation, work order dispatch, and post-repair verification in ~8 seconds).*

---

## 2. Seed Accounts & Role-Based Credentials

The database comes pre-seeded with 4 distinct roles and verified credentials for evaluation:

| User Role | Username | Password | Permitted Features & Viewport |
| :--- | :--- | :--- | :--- |
| **Maintenance Lead** *(Recommended)* | `lead` | `lead123` | Full access: triage queue, work order dispatch, asset management, verification reviews. |
| **Field Technician** | `technician` | `tech123` | Technician portal: assigned work orders, post-repair recording, repair logs. |
| **Pump Operator** | `operator` | `op123` | Recording studio, asset inspection, quality check, offline sync queue. |
| **System Administrator** | `admin` | `admin123` | Complete administrative control, audit logs, system settings, user management. |

---

## 3. Seed Assets for Live Demonstration

Three illustrative community pumps are pre-configured in the database to demonstrate different operational states:

1. **`P-014` — Kadabagere Borewell #3** *(Critical Demo Asset)*
   - **Status**: `CRITICAL` / `INVESTIGATE`
   - **Community Context**: 450 households dependent, 0.5 days backup water buffer.
   - **Acoustic Signature**: Elevated high-frequency acoustic friction and cavitation noise; ready for priority triage and work order generation.
2. **`P-022` — Bettahalasur Community Pump #1**
   - **Status**: `HEALTHY` / Baseline Locked
   - **Community Context**: 280 households dependent, 2.0 days backup buffer.
   - **Acoustic Signature**: Normal smooth baseline operation.
3. **`P-031` — Nelamangala Intake Pump #2**
   - **Status**: `CALIBRATING`
   - **Community Context**: 620 households dependent, newly onboarded asset collecting initial calibration recordings.

---

## 4. Step-by-Step Live Demonstration Walkthrough

Follow this 5-stage demonstration script to evaluate the core features of SVARAFLOW:

### Stage 1: The Tactical Overview & Live Anomaly Alert
1. Open `http://localhost:3000` in the browser and log in with username `lead` / password `lead123`.
2. **Observe**:
   - The Neumorphic UI design language: soft inset/outset drop shadows and high-contrast typography.
   - Top KPI cards showing fleet status: Total Assets (3), Active Work Orders (1), Anomalies Detected (1), Fleet Health (74%).
   - Urgent banner alerting of abnormal acoustic divergence on **Pump P-014**.
   - Interactive pump map and recent anomaly event feed.

### Stage 2: Dual-Modality Recording Studio & 3D Acoustic Orb
1. Click **Record** in the top navigation bar (`/record`).
2. Select pump **`P-014` (Kadabagere Borewell #3)** from the dropdown.
3. **Observe**:
   - The interactive **3D Acoustic Orb** pulsating gently on the screen.
   - Dual sensing toggles: Microphone Audio + Accelerometer Vibration.
4. Click **Start 10s Inspection Recording** (or use the simulated inspection generator).
5. **Observe**:
   - The Acoustic Orb deforms dynamically in real time, reacting to audio frequencies and changing color based on incoming spectral energy.
   - Real-time countdown timer and audio waveform envelope.
   - Upon completion, the **Audio Quality Gate** evaluates the capture: SNR: $22.4\text{ dB}$ (Passed), Clipping: $0.0\%$ (Passed).

### Stage 3: Acoustic & Vibration Diagnostic Analysis
1. Navigate to **Analysis** (`/analysis`) or inspect the newly recorded sample.
2. **Observe**:
   - **WaveSurfer.js** interactive waveform player with play/pause, temporal scrubbing, and zoom controls.
   - **Log-Mel Spectrogram**: Interactive 2D canvas displaying frequency energy across the 20 Hz – 20 kHz spectrum with high-frequency acoustic anomalies clearly visible.
   - **3-Axis Vibration Viewer**: Time-domain accelerometer graph ($A_x, A_y, A_z$) with gravity detrending.
   - **Acoustic Baseline Comparison**: Red current observation envelope overlaid against the grey historical baseline envelope.

### Stage 4: Socially-Aware Priority Triage & Work Order Dispatch
1. Click **Priority** in the navigation bar (`/priority`).
2. **Observe**:
   - The multi-factor priority triage queue: Pump `P-014` is ranked #1 with an urgency score of **86/100**.
   - **The 5-Factor Breakdown**:
     - Anomaly Severity Score: 82/100 (Weight: 35%)
     - Dependent Households Score: 90/100 (450 households; Weight: 25%)
     - Backup Water Buffer Deficit: 95/100 (Only 0.5 days buffer remaining; Weight: 20%)
     - Anomaly Trend: 75/100 (Weight: 10%)
     - Technician Flags: 70/100 (Weight: 10%)
3. Click **Dispatch Work Order**.
4. Confirm work order creation: Work Order `WO-2026-P014` is generated and assigned to Field Technician `technician`.

### Stage 5: Technician Repair & Closed-Loop Post-Repair Verification Gate
1. Log out and log in as `technician` (password `tech123`), or navigate directly to `/work-orders`.
2. Click on the newly dispatched work order for **Pump P-014**.
3. Click **Start Repair** (status transitions to `IN_PROGRESS`).
4. Fill in the technician maintenance findings:
   - *Component Inspected*: Drive-End Roller Bearing.
   - *Action Taken*: Flushed contaminated grease, replaced worn SKF 6308 deep groove ball bearing, aligned motor coupling.
5. Attempt to close the work order: Note that the **Complete & Close** button is disabled until post-repair verification is performed.
6. Navigate to **Verification** (`/verification`) or click **Perform Post-Repair Verification**.
7. Ingest/record the post-repair 10-second audio sample.
8. **Observe**:
   - Side-by-side Before/After audio comparison.
   - Pre-repair anomaly score: $0.82 \to$ Post-repair anomaly score: $0.26$.
   - **Acoustic Recovery Delta**: **$68.3\%$ anomaly reduction**.
   - The verification gate approves the ticket: Status transitions to `VERIFIED` and `CLOSED`.
   - Pump `P-014` baseline is updated with the healthy restored acoustic signature.

---

## 5. Offline Resilience Demonstration

1. Navigate to `/offline` in the web application.
2. Open Chrome DevTools $\to$ Network tab $\to$ Select **Offline**.
3. Navigate to `/record` and perform a pump inspection.
4. **Observe**:
   - The application does not crash.
   - The recording is captured and saved directly into browser **IndexedDB** (`svaraflow-offline-db`).
   - The offline sync indicator displays: **1 Pending Sync Item**.
5. Switch the Network tab back to **Online** and navigate to `/offline`.
6. Click **Synchronize Pending Queue**.
7. **Observe**:
   - Background worker transmits the queued payload to `/api/inspections/sync`.
   - Backend reconciles the payload and updates the database.
   - Offline queue clears to 0.
