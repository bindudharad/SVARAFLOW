# System Administrator & Governance Guide — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. System Administration Scope

Administrators (`ADMINISTRATOR`) manage user accounts, RBAC permissions, system-wide priority weights, database maintenance, and governance audit trails.

---

## 2. Dynamic Priority Weight Calibration

The community impact priority engine uses 5 adjustable weights. Administrators can tune these in `/settings` without restarting the server:

```mermaid
pie title Production Default Priority Weights
    "Anomaly Severity (0.35)" : 35
    "Households Dependent (0.25)" : 25
    "Backup Vulnerability (0.20)" : 20
    "Repeat Issue History (0.10)" : 10
    "Technician Context (0.10)" : 10
```

### Procedure to Re-Calibrate:
1. Navigate to `/settings`.
2. Locate the **Community Priority Weights** card.
3. Adjust sliders:
   - During drought emergencies: Increase `households_dependent` and `backup_vulnerability`.
   - During scheduled preventive overhauls: Increase `repeat_issue_history` and `technician_context`.
4. Ensure weights sum to $1.00$ ($100\%$).
5. Click **"Save Weights Configuration"**.
6. The backend updates the `application_settings` table and logs the modification in `audit_logs`.

---

## 3. Auditing & Governance Compliance

Under `/settings` $\rightarrow$ **Audit Logs**, administrators can inspect an immutable chronological record of all system events:
- User login attempts and session creations.
- Baseline sample approvals and model re-trainings.
- Work order creations, assignments, and status transitions.
- Priority weight modifications.
- Asset creations, updates, and deletions.
