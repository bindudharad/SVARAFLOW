# User Personas — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  
**Source of Information:** Field Maintenance Workflows, Role-Based Access Control Schemas  

---

## 1. Persona Overview Matrix

```mermaid
graph TD
    A[SVARAFLOW Personas] --> B[Aarav Patel<br/>Field Technician]
    A --> C[Meera Nair<br/>System Operator]
    A --> D[Vikram Rao<br/>Maintenance Lead]
    A --> E[Dr. Sunita Sharma<br/>System Administrator]

    B -->|Captures audio & vibration<br/>Submits repair logs| F[Mobile PWA / Field App]
    C -->|Monitors fleet priority<br/>Dispatches work orders| G[Priority & Triage Dashboard]
    D -->|Approves baselines<br/>Verifies repairs before closure| H[Engineering Review Suite]
    E -->|Configures weights<br/>Manages RBAC & audits| I[Admin & Governance Console]
```

---

## 2. Detailed Persona Profiles

### Persona 1: Field Technician
- **Name:** Aarav Patel
- **Age:** 31
- **Role in System:** `FIELD_TECHNICIAN`
- **Location:** Ward 2 & Rural Outskirts, District Water Board
- **Device:** Mid-tier Android Smartphone (Redmi Note 12 / Samsung Galaxy M14)
- **Technical Literacy:** Moderate; comfortable with WhatsApp, YouTube, and mobile forms; non-specialist in vibration analysis.
- **Goals:**
  - Complete 8–12 pump inspections per day without complex equipment.
  - Record reliable acoustic and vibration data without false reject messages.
  - Access pump details and submit repair logs even in zero-reception valleys.
- **Pain Points:**
  - Carries heavy toolbags; cannot carry specialized \$10,000 laser vibrometers.
  - Previous apps crashed or lost unsaved data when cellular connection dropped.
  - Frustrated when blamed for recurring pump failures caused by unverified contractor repairs.
- **How SVARAFLOW Solves This:**
  - One-click 10-second capture using the phone in his pocket.
  - Instant offline caching in IndexedDB with automatic background sync.
  - Clear casing placement instructions and safety warnings.

### Persona 2: System Operator / Dispatcher
- **Name:** Meera Nair
- **Age:** 28
- **Role in System:** `SYSTEM_OPERATOR`
- **Location:** Municipal Water Control Room
- **Device:** Laptop / Desktop Workstation (Chrome browser)
- **Technical Literacy:** High; experienced with spreadsheets, GIS portals, and ticketing tools.
- **Goals:**
  - Quickly triage daily anomaly alerts across 60+ decentralized community pumps.
  - Allocate scarce maintenance crews to the pumps where failure would cause maximum community distress.
  - Generate work orders and export dispatch CSVs for morning municipal briefings.
- **Pain Points:**
  - Overwhelmed by raw alarms without community context (e.g., cannot tell which pump serves 400 homes vs. 20 homes).
  - Pressured by local council members demanding immediate repairs on low-priority assets.
- **How SVARAFLOW Solves This:**
  - Community-impact priority queue ranks assets by social and technical vulnerability.
  - Objective 0–100 priority scores justify dispatch decisions with empirical data.
  - Single-click work order creation from the priority queue.

### Persona 3: Maintenance Lead / Mechanical Engineer
- **Name:** Vikram Rao
- **Age:** 47
- **Role in System:** `MAINTENANCE_LEAD`
- **Location:** Central Engineering Division
- **Device:** Tablet & Desktop Workstation
- **Technical Literacy:** Very High; 20+ years of mechanical pumping, hydraulic engineering, and maintenance oversight.
- **Goals:**
  - Ensure quality control before closing maintenance tickets.
  - Review healthy operating baselines to prevent contaminated reference spectra.
  - Verify that post-repair spectral signatures have genuinely returned to normal baseline bands.
- **Pain Points:**
  - Contractors submit completion invoices claiming repairs were made when only superficial cosmetic fixes were done.
  - Lack of historical spectral data to track multi-year pump degradation trends.
- **How SVARAFLOW Solves This:**
  - Baseline approval interface requiring 5 validated reference captures before activating AI screening.
  - Side-by-side Before/After verification view with waveform, spectrogram, and feature delta metrics.
  - Recalibration recommendation flag when extensive overhauls alter the pump's acoustic signature.

### Persona 4: System Administrator / IT Governance Lead
- **Name:** Dr. Sunita Sharma
- **Age:** 42
- **Role in System:** `ADMINISTRATOR`
- **Location:** State Infrastructure IT Directorate
- **Device:** MacBook Pro / Enterprise Workstation
- **Technical Literacy:** Expert; security protocols, database management, cloud hosting, and compliance.
- **Goals:**
  - Maintain data privacy, auditability, and role-based access control.
  - Calibrate system-wide priority weights during regional drought emergencies.
  - Monitor API uptime and database health.
- **Pain Points:**
  - Regulatory compliance demands full audit trails for municipal equipment decisions.
  - Hardcoded formulas that cannot be adjusted when water buffer requirements change.
- **How SVARAFLOW Solves This:**
  - Immutable audit logs capturing every user login, baseline approval, and priority change.
  - Dynamic application settings endpoint allowing priority weight updates without deploying new code.
  - Docker Compose and environment-based configuration for easy hosting.
