# Frontend Architecture Specification — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/web/`, `next.config.ts`, `globals.css`  

---

## 1. Frontend Technology Stack

- **Framework:** Next.js 15.1.3 (App Router with React Server Components + Client Boundary components).
- **UI Library:** React 19.0.0.
- **Language:** TypeScript 5.7.2 (Strict type checking enabled, zero compiler errors).
- **Styling:** Tailwind CSS 3.4.17 with custom neumorphic CSS utilities.
- **Audio Rendering:** WaveSurfer.js 7.8.11 for real-time waveform visualization and interactive scrubbing.
- **Data Visualizations:** HTML5 Canvas API (custom Log-Mel spectrogram renderer and 3-axis vibration plotter) + Recharts 2.15.0.
- **Icons:** Lucide React 0.468.0.
- **Local Persistence:** HTML5 IndexedDB API via custom wrapper (`offlineQueue.ts`).

---

## 2. Directory & Route Organization

```text
apps/web/
├── app/
│   ├── layout.tsx                  # Root layout, AppShell container, font imports
│   ├── globals.css                 # Neumorphic CSS classes, color variables, custom scrollbars
│   ├── page.tsx                    # Master Operations Dashboard (Fleet overview, 3D Orb, timeline)
│   ├── login/page.tsx              # JWT Authentication portal supporting all 4 RBAC roles
│   ├── assets/
│   │   ├── page.tsx                # Pump Asset Registry table & search
│   │   └── [id]/page.tsx           # Asset detail: specs, baseline version history, trend chart
│   ├── record/page.tsx             # 10s dual-modality mobile capture, safety banner, sensor gauge
│   ├── inspections/
│   │   ├── page.tsx                # Historical inspections table with quality badges
│   │   └── [id]/page.tsx           # Inspection evidence: dual waveforms, spectrogram, vibration traces
│   ├── priority/page.tsx           # Community-impact prioritized triage queue & CSV export
│   ├── work-orders/
│   │   ├── page.tsx                # Work order dispatch and status kanban
│   │   └── [id]/page.tsx           # Work order detail: repair submission & Before/After verification
│   ├── anomalies/page.tsx          # Anomaly event registry with multi-modal contributor cards
│   ├── analytics/page.tsx          # Ward reliability metrics and fleet status distribution charts
│   └── settings/page.tsx           # Priority weights tuner, RBAC permissions, audit log viewer
├── components/
│   ├── AppShell.tsx                # Topbar navigation, online/offline status pill, notifications
│   ├── AcousticOrb3D.tsx           # Three.js/CSS 3D orbital animation with pointer-tilt parallax
│   ├── StatusBadge.tsx             # Neumorphic status badges (Quality, Priority, Demo badge)
│   └── WaveformAndSpectrogram.tsx  # WaveSurfer player, SpectrogramViewer, VibrationWaveformViewer, VibrationFFTViewer
├── lib/
│   ├── types.ts                    # TypeScript interfaces matching backend Pydantic models
│   └── offlineQueue.ts             # IndexedDB wrapper for offline captures and background sync
└── services/
    └── api.ts                      # Axios/Fetch API client with JWT bearer interceptors
```

---

## 3. Neumorphic Design System & Tokens

The visual identity is derived directly from the approved design reference (`svaraflow_dashboard.html`). Custom classes defined in `app/globals.css`:

```css
/* Base Canvas Background */
body {
  background-color: #ebf0f7;
  color: #1d2b40;
}

/* Extruded Neumorphic Card (Raised) */
.neu-card {
  background: #ebf0f7;
  box-shadow: 8px 8px 16px #cfd7e3, -8px -8px 16px #ffffff;
  border-radius: 18px;
}

/* Inset Neumorphic Well (Pressed / Recessed) */
.neu-inset {
  background: #ebf0f7;
  box-shadow: inset 4px 4px 8px #cfd7e3, inset -4px -4px 8px #ffffff;
  border-radius: 14px;
}

/* Primary Action Button with Gradient */
.neu-btn-primary {
  background: linear-gradient(135deg, #5278ed 0%, #3e62d4 100%);
  box-shadow: 4px 4px 10px rgba(82, 120, 237, 0.35), -4px -4px 10px #ffffff;
  color: #ffffff;
  font-weight: 700;
  border-radius: 12px;
}
```

---

## 4. Dual Sensor Capture Flow in Browser

```mermaid
flowchart TD
    Start[User taps 'Start Capture'] --> CheckSensors{Sensors Available?}
    CheckSensors -->|Mic Supported| InitAudio[Request getUserMedia stream]
    CheckSensors -->|No Mic| Reject[Display Error Banner]
    InitAudio --> InitVib{DeviceMotionEvent in window?}
    InitVib -->|Yes| ListenVib[Attach devicemotion event listener]
    InitVib -->|No/Desktop| FallbackVib[Set Sensor Status: FALLBACK_AUDIO_ONLY]
    ListenVib & FallbackVib --> Timer[Start 10s Countdown Timer]
    Timer --> Stop[Timer completes at 10.0s]
    Stop --> StopRec[MediaRecorder.stop & removeEventListener]
    StopRec --> QualityCheck[Validate Blob Size & Sample Count]
    QualityCheck --> RenderPreview[Render Local Audio Preview & Vibration Traces]
```

---

## 5. Offline Queue & Background Sync (`offlineQueue.ts`)

- **IndexedDB Schema:** Store `recording_queue` with primary key `id` (client-generated idempotency key: `offline_${timestamp}_${random}`).
- **Data Encapsulated:** Audio blob, 3-axis accelerometer sample array, pump ID, operating state, recording orientation, notes, and retry count.
- **Network Awareness:** Listens to `window.addEventListener('online')` and `window.addEventListener('offline')`.
- **Automatic Sync:** When `online` fires, iterates through all items with status `PENDING` or `RETRY REQUIRED`, calls `uploadQueuedItem()`, and updates state to `UPLOADED` upon 201 Created from backend.
