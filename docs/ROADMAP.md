# Product Development Roadmap — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  
**Source of Information:** Technical Architecture, Pilot Deployment Strategy  

---

## 1. Roadmap Overview & Milestones

```mermaid
gantt
    title SVARAFLOW Evolution Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1 (MVP Delivered)
    Core Audio Pipeline & Isolation Forest   :done, 2026-11-15, 2026-11-20
    Neumorphic UI & Vibration Capture        :done, 2026-11-21, 2026-11-25
    Automated QA & E2E Lifecycle            :done, 2026-11-24, 2026-11-25
    section Phase 2 (Pilot Deployment)
    Ward 2 Pilot (25 Community Pumps)       :active, 2026-12-05, 2027-01-31
    Phone Calibration Matrix Expansion      :2026-12-15, 2027-01-15
    Multi-Lingual Field UI (Hindi, Kannada) :2027-01-01, 2027-02-15
    section Phase 3 (Advanced AI & Scale)
    Edge ONNX Inference on Device           :2027-02-01, 2027-03-31
    Hydraulic SCADA & Pressure Ingestion    :2027-03-01, 2027-04-30
    Automated Spare Part Inventory Link     :2027-04-01, 2027-05-31
```

---

## 2. Detailed Phase Breakdown

### Phase 1: Competition MVP (Delivered & Verified — Nov 2026)
- **Delivered Capabilities:**
  - Neumorphic Next.js 15 UI with all 11 routes operational.
  - 38 Librosa acoustic feature extraction + 12 FFT vibration metrics.
  - Unsupervised Isolation Forest baseline screening per pump asset.
  - 5-factor community-impact priority calculation.
  - Full work order lifecycle with Before/After post-repair verification.
  - Offline IndexedDB queue with idempotent background sync.
  - 100% test pass rate across 12 Pytest backend tests and 7 Vitest frontend tests.

### Phase 2: Municipal Pilot & Field Validation (Q1 2027)
- **Cohort Deployment:** Deploy to 25 community drinking water pumps in collaboration with a municipal water utility partner across 5 administrative wards.
- **Hardware Calibration Matrix:** Build an expanded calibration lookup table for 15 widespread commercial smartphone models (Samsung Galaxy A/M series, Redmi, Realme, Vivo, iPhone) to normalize sensor sensitivity curves.
- **Multi-Lingual Localization:** Implement Hindi, Kannada, Tamil, and Telugu language packs in the mobile PWA to empower non-English-fluent village pump caretakers.
- **Magnetic Phone Attachment Clip:** Distribute low-cost 3D-printed magnetic alignment brackets to ensure repeatable, standardized placement on cast-iron pump bearing casings.

### Phase 3: Edge AI Inference & Enterprise Scaling (Q2 2027)
- **On-Device Edge ML via ONNX Runtime Web:** Export trained Isolation Forest baseline models to ONNX; execute feature extraction and screening locally inside the smartphone browser using WebAssembly/WebGPU, providing instant screening scores with zero cloud API latency.
- **Hydraulic & SCADA Telemetry Fusion:** For installations with flow meters and pressure gauges, ingest hydraulic pressure delta alongside acoustic/vibration signatures to identify impeller cavitation earlier.
- **ERP & Spare Parts Integration:** Connect verified work orders directly to municipal inventory systems (SAP/ERP) to automatically reserve bearing assemblies, mechanical seals, and O-ring sets upon work order approval.
