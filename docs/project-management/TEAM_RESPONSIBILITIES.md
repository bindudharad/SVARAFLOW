# Team Responsibilities & RACI Matrix — SVARAFLOW

This document outlines the organizational structure, team responsibilities, specialization roles, and the formal RACI (Responsible, Accountable, Consulted, Informed) matrix for **Team FOXGLITCH** in the development of **SVARAFLOW** for the **Prasunex Innovathon 2026**.

---

## 1. Team FOXGLITCH Core Roster

```mermaid
graph TD
    subgraph Team FOXGLITCH
        Lead["Bindudhara D<br/>Team Lead & Principal Architect"]
        AI["Vishwanath B S<br/>AI/ML & Signal Processing Lead"]
        FullStack["Sreyas R<br/>Senior Full-Stack & DevOps Engineer"]
    end

    Lead -->|Architecture, System Design, Prioritization| Architecture["System Architecture & Prioritization Engine"]
    AI -->|Acoustic & Vibration Pipelines, Sensor Fusion| ML["Audio/Vibration Signal Processing & ML Models"]
    FullStack -->|Next.js 15 UI, FastAPI Backend, Offline Sync| FullStackWork["Frontend UI/UX, Backend APIs & DevOps"]
```

### 1.1 Team Member Profiles & Primary Ownership

#### Bindudhara D — Team Lead & Principal Software Architect
- **Primary Ownership**: System Architecture, Public Infrastructure Domain Research, Social Impact Prioritization Engine, Work Order Lifecycle, Technical Documentation.
- **Key Contributions**:
  - Conceptualized the asset-specific baseline strategy and non-diagnostic screening paradigm.
  - Formulated the 5-factor socially-aware prioritization algorithm.
  - Architected the closed-loop post-repair verification gate.
  - Directed Round 3 technical execution and competition defense strategy.

#### Vishwanath B S — AI/ML & Signal Processing Lead
- **Primary Ownership**: Audio Signal Processing (Librosa), Vibration Processing (SciPy), Feature Engineering, Unsupervised Anomaly Screening, Sensor Fusion.
- **Key Contributions**:
  - Implemented the 38-feature acoustic extraction pipeline (MFCCs, spectral contrast, rolloff).
  - Built the 3-axis accelerometer gravity detrending and Welch PSD vibration pipeline.
  - Designed the `HybridAnomalyDetector` combining Isolation Forest and vibration z-score scoring.
  - Calibrated SNR and clipping rejection thresholds for harsh field environments.

#### Sreyas R — Senior Full-Stack & DevOps Engineer
- **Primary Ownership**: Next.js 15 Web Frontend, Neumorphic UI Design System, WebGL Acoustic Orb, FastAPI REST APIs, Database Architecture, IndexedDB Offline Sync.
- **Key Contributions**:
  - Converted the approved `svaraflow_dashboard.html` design into a responsive Next.js 15 application.
  - Built the real-time 3D Acoustic Orb (Three.js) and WaveSurfer.js audio visualizers.
  - Implemented client-side offline queueing and background sync via IndexedDB.
  - Configured PostgreSQL Docker containerization, SQLite local dev environment, and automated test runners.

---

## 2. Formal RACI Matrix

The RACI matrix defines operational accountability across all major project milestones:
- **R (Responsible)**: The person who performs the activity to achieve the deliverable.
- **A (Accountable)**: The sole individual with final decision-making authority and veto power.
- **C (Consulted)**: Subject matter advisor who provides critical input and feedback.
- **I (Informed)**: Kept updated on progress and outcomes.

| Project Deliverable / Milestone | Bindudhara D | Vishwanath B S | Sreyas R |
| :--- | :---: | :---: | :---: |
| **System Architectural Specification** | **A / R** | C | C |
| **Database Schema & Relational Design** | A | C | **R** |
| **Audio Quality & Feature Extraction Pipeline** | C | **A / R** | I |
| **Vibration Signal Processing & FFT** | C | **A / R** | I |
| **Hybrid ML Anomaly Screening Architecture** | C | **A / R** | I |
| **Social Impact Prioritization Engine** | **A / R** | C | I |
| **FastAPI REST API Routes & Authentication** | A | C | **R** |
| **Next.js 15 Neumorphic Frontend UI** | C | I | **A / R** |
| **3D Acoustic Orb & Waveform Visualizers** | C | C | **A / R** |
| **IndexedDB Offline Queue & Background Sync** | C | I | **A / R** |
| **Work Order Lifecycle & Post-Repair Gate** | **A / R** | C | R |
| **Automated Testing Suites (Pytest & Vitest)**| A | R | R |
| **Demonstration Seed Data & Lifecycle Script** | A | R | R |
| **Slide Deck & Competition Presentation** | **A / R** | C | C |
| **Technical Documentation Knowledge Base** | **A / R** | C | C |
