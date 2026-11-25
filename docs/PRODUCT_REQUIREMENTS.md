# Product Requirements Document (PRD) — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** Engineering Specifications, Model Schemas, Automated Test Suite  

---

## 1. Functional Requirements (FR)

### FR-01: User Authentication & Role-Based Access Control (RBAC)
- **FR-01.1:** Secure JWT authentication via `POST /api/auth/login` and `POST /api/auth/register`.
- **FR-01.2:** Support 4 distinct role tiers:
  - `FIELD_TECHNICIAN`: Perform mobile capture, upload inspection audio/vibration, submit physical repair findings.
  - `SYSTEM_OPERATOR`: Monitor priority queue, fleet map, generate work orders, dispatch technicians.
  - `MAINTENANCE_LEAD`: Review and approve baseline recordings, assign technicians, approve post-repair verification sign-offs.
  - `ADMINISTRATOR`: User management, RBAC configuration, audit logs, system-wide priority weight calibration.

### FR-02: Pump Asset Registry & Lifecycle Tracking
- **FR-02.1:** Full CRUD operations for community pump assets (`POST`, `GET`, `PUT`, `DELETE /api/assets`).
- **FR-02.2:** Metadata attributes must include: unique pump code (e.g., `P-014`), name, location, GPS latitude/longitude, pump type, operating state, households dependent, backup storage availability, and storage buffer hours.
- **FR-02.3:** Asset operational status tracking: `STABLE`, `MONITORING`, `INSPECTION_REQUIRED`, `UNDER_MAINTENANCE`, `OFFLINE`.

### FR-03: Standardized Dual-Modality Mobile Capture
- **FR-03.1:** Web-based 10-second capture countdown via HTML5 `MediaRecorder` API.
- **FR-03.2:** Audio capture format: WebM/Opus, converted and resampled to standardized 22,050 Hz 16-bit PCM mono WAV.
- **FR-03.3:** Vibration capture: Built-in 3-axis accelerometer recording ($X, Y, Z$ in $\text{m/s}^2$ + millisecond timestamps) via HTML5 `DeviceMotionEvent`.
- **FR-03.4:** Device safety protocol banner: Display clear warnings prohibiting phone placement near live electrical terminals or rotating couplings.

### FR-04: Automated Signal Quality Assessment
- **FR-04.1:** Real-time audio validation gate classifying recordings as `ACCEPTABLE`, `WARNING`, or `REJECTED`.
- **FR-04.2:** Rejection criteria: Duration $< 3.0$ seconds, clipping ratio $> 5\%$, silence ratio $> 85\%$, or RMS energy $< 0.002$.
- **FR-04.3:** Accelerometer quality criteria: Reject if samples $< 30$; flag warning if duration $< 3.0$s, sampling rate $< 25$ Hz, sampling jitter $> 20$ ms, or zero-motion detected.

### FR-05: Signal Processing & Visual Evidence Rendering
- **FR-05.1:** Audio: Extract 38 numeric features via Librosa; generate 360-point downsampled waveform array and $48 \times 64$ Log-Mel spectrogram matrix.
- **FR-05.2:** Vibration: Detrend DC gravity component; compute 3-axis RMS, resultant magnitude, peak acceleration, crest factor, kurtosis, and FFT power spectrum up to Nyquist frequency.
- **FR-05.3:** Frontend visualizers: Interactive WaveSurfer audio waveform player, canvas Log-Mel spectrogram viewer, 3-axis vibration trace viewer with axis toggles ($X, Y, Z, \text{Magnitude}$), and FFT harmonic spectrum viewer.

### FR-06: Asset-Specific & Phone-Specific Baseline Engine
- **FR-06.1:** Maintain baseline states: `NOT CREATED`, `BUILDING`, `ACTIVE`, `NEEDS RECALIBRATION`.
- **FR-06.2:** Minimum 5 approved baseline recordings required to transition baseline status to `ACTIVE`.
- **FR-06.3:** Versioned baseline artifacts storing mean and standard deviation vectors for both audio and vibration, tagged with phone model metadata.

### FR-07: Hybrid Anomaly Screening & Modality Fusion
- **FR-07.1:** Train pump-specific Isolation Forest model on approved acoustic baseline vectors; compute vibration Mahalanobis z-score deviations.
- **FR-07.2:** Sensor fusion: Combine audio score (65%) and vibration score (35%) into a unified continuous score (0.00 to 1.00).
- **FR-07.3:** Output explainability: List primary contributing features with individual z-scores and percentage deviations.
- **FR-07.4:** Categorization: `NORMAL` ($< 0.40$), `MILD_DEVIATION` ($0.40–0.69$), `SIGNIFICANT_DEVIATION` ($\ge 0.70$), or `INSUFFICIENT_BASELINE`.

### FR-08: Community-Impact Prioritization Engine
- **FR-08.1:** Compute a 0–100 urgency index:
  $$\text{Priority Score} = w_1 \cdot \text{Anomaly} + w_2 \cdot \text{Households} + w_3 \cdot \text{BackupDeficit} + w_4 \cdot \text{RepeatHistory} + w_5 \cdot \text{TechContext}$$
- **FR-08.2:** Provisional baseline weights: Anomaly (35%), Households (25%), Backup (20%), Repeat History (10%), Technician Context (10%).
- **FR-08.3:** Triage classification: `HIGH PRIORITY` ($\ge 65$), `MEDIUM PRIORITY` ($40–64$), `LOW PRIORITY` ($< 40$), or `INSUFFICIENT EVIDENCE`.

### FR-09: Work Order Lifecycle & Post-Repair Verification
- **FR-09.1:** Work order states: `OPEN` $\rightarrow$ `ASSIGNED` $\rightarrow$ `IN PROGRESS` $\rightarrow$ `REPAIR COMPLETED` $\rightarrow$ `VERIFIED` $\rightarrow$ `CLOSED`.
- **FR-09.2:** Technician physical log: Require entry of physical observations, technician-confirmed cause, work performed, and parts replaced.
- **FR-09.3:** Post-repair verification: Require post-repair acoustic capture; generate side-by-side Before/After comparison of waveforms, spectrograms, vibration traces, and delta features.

### FR-10: Offline-First Operation & Queue Synchronization
- **FR-10.1:** IndexedDB storage queue for inspections captured offline.
- **FR-10.2:** Support idempotent resubmission using client-generated UUID idempotency keys to prevent duplicate records upon network reconnection.

---

## 2. Non-Functional Requirements (NFR)

| ID | Category | Requirement Description | Target Metric |
|---|---|---|---|
| **NFR-01** | **Performance** | API inference latency for 10-second audio + vibration processing. | $< 1.5$ seconds |
| **NFR-02** | **Storage Efficiency** | Audio downsampling and spectrogram matrix compression for rapid mobile rendering. | Payload $< 120$ KB per inspection |
| **NFR-03** | **Mobile Responsiveness** | Neumorphic UI rendering across mobile viewports (360px to 1440px+). | 100% responsive, touch-friendly |
| **NFR-04** | **Data Integrity** | Foreign key referential integrity with cascade constraints on assets, recordings, and work orders. | Zero orphaned records |
| **NFR-05** | **Offline Durability** | Audio blobs and vibration arrays safely preserved across browser tab closes and restarts. | Zero data loss in IndexedDB |
| **NFR-06** | **Security** | Password hashing via BCrypt; stateless JWT token expiration; CORS domain restrictions. | OWASP compliant |
| **NFR-07** | **Maintainability** | Clean monorepo structure with automated pytest and vitest test coverage. | 100% automated test pass rate |
