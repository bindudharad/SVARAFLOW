# Universal Operations Manual — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Application Navigation & Dashboard Overview

Upon signing into SVARAFLOW (`http://localhost:3000`), users are greeted by the Neumorphic Operations Dashboard:

```mermaid
graph TD
    Dashboard[Dashboard /] --> FleetKPIs[Fleet Status Cards: Stable, Monitoring, Needs Inspection]
    Dashboard --> Orb3D[3D Acoustic Orb Widget]
    Dashboard --> PrioQueue[Live Priority Triage Queue]
    Dashboard --> QuickNav[Quick Navigation Sidebar]
    
    QuickNav --> Assets[/assets - Pump Registry]
    QuickNav --> Capture[/record - 10s Capture]
    QuickNav --> Insps[/inspections - Inspection Records]
    QuickNav --> Priority[/priority - Impact Queue]
    QuickNav --> WOs[/work-orders - Maintenance Lifecycle]
    QuickNav --> Anomalies[/anomalies - Screening Events]
    QuickNav --> Analytics[/analytics - Reliability Charts]
    QuickNav --> Settings[/settings - Weights & RBAC]
```

### Dashboard Key Performance Indicators (KPIs)
- **Stable Pumps:** Pumps operating with anomaly score $< 0.40$ and verified healthy acoustic spectra.
- **Monitoring Pumps:** Assets exhibiting mild deviations ($0.40–0.69$) scheduled for close observation.
- **Inspection Required:** High-deviation assets ($\ge 0.70$) requiring immediate technician dispatch.
- **Under Maintenance:** Assets with active open work orders.

---

## 2. Status Badge Legend

| Status Badge | Visual Style | Meaning |
|---|---|---|
| `STABLE` / `NORMAL` / `ACCEPTABLE` | Soft Mint (`#def0eb`) | Asset operating within normal baseline acoustic parameters. |
| `MONITORING` / `MILD_DEVIATION` | Warm Amber (`#f7ecd9`) | Moderate acoustic/vibration shift; monitor trend. |
| `INSPECTION_REQUIRED` / `SIGNIFICANT_DEVIATION` | Soft Red (`#f6e5e5`) | High anomaly detected; dispatch technician immediately. |
| `HIGH PRIORITY` | Soft Red (`#f6e5e5`) | Priority index $\ge 65/100$; emergency social vulnerability. |
| `ASSIGNED` / `IN PROGRESS` | Soft Blue (`#e2ebff`) | Work order assigned or undergoing physical field repair. |
| `REPAIR COMPLETED` / `UNDER_MAINTENANCE` | Soft Purple (`#eae6ff`) | Physical repair completed; awaiting post-repair verification. |
| `VERIFIED` | Soft Mint (`#def0eb`) | Before/after spectral evidence confirmed; ready to close. |
| `SIMULATED DEMO` | Neutral Gray (`#e1e7f0`) | Synthetic benchmark demonstration record. |
