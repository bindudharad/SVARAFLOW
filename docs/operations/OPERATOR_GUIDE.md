# System Operator Triage & Dispatch Guide — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Operating the Priority Queue

The **Priority Queue** (`/priority`) is the primary operational dashboard for municipal water controllers and dispatchers.

```mermaid
flowchart LR
    A[Incoming Inspections] --> B[Priority Engine 0-100]
    B --> C{Priority Level}
    C -->|Score >= 65| High[HIGH PRIORITY: Emergency Same-Day Dispatch]
    C -->|Score 40 - 64| Med[MEDIUM PRIORITY: 48-Hour Inspection Cycle]
    C -->|Score < 40| Low[LOW PRIORITY: Routine Monitoring]
    High --> D[Click 'Generate Work Order']
    D --> E[Assign to Available Ward Technician]
```

---

## 2. Decision Protocol for High-Priority Alerts

When an asset appears in the queue with status `HIGH PRIORITY` (e.g., `P-014` with score `88.5`):
1. **Inspect Contributing Factors:** Click on the pump row to view the factor breakdown:
   - Is the high priority driven by a massive population dependency (e.g., 380 households)?
   - Is backup storage at 0 hours (immediate dry taps for the community)?
   - Has this pump experienced repeated deviation alerts over the last 3 inspections?
2. **Review Multi-Modal Screening:** Click on the linked inspection to check whether both audio and vibration exhibited significant deviations (`DUAL_MODALITY`, Confidence: `HIGH`).
3. **Generate Work Order:**
   - Click **"Generate Work Order"**.
   - Review pre-populated priority and reason string.
   - Enter technician instructions (e.g., *"Check bearing wear and inspect suction line for cavitation"*).
   - Set due date.
4. **Assign Field Crew:** Select an available certified field technician from the assignment dropdown and click **"Assign Technician"**.
5. **Export Dispatch Report:** Click **"Export CSV"** to generate an offline briefing sheet for morning maintenance scrums.
