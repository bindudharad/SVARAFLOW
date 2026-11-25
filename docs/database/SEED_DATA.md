# Demonstration Seed Data & Synthetic Profiles — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `scripts/seed_demo_data.py`  

---

## 1. Seed Script Execution

The complete demonstration dataset is initialized via the automated script:
```powershell
python scripts/seed_demo_data.py
```

The script guarantees idempotent execution: if demo pumps (`P-014`) are already detected in the database, it skips duplicate creation.

---

## 2. Seeded User Accounts (All 4 RBAC Roles)

All demo accounts share the standard password: `DemoUser123!`

| Role Name | Email Address | Display Name | Permissions & Scope |
|---|---|---|---|
| `FIELD_TECHNICIAN` | `tech@svaraflow.demo` | Aarav Patel (Demo Tech) | Field mobile capture, repair logs, physical notes. |
| `SYSTEM_OPERATOR` | `operator@svaraflow.demo` | Meera Nair (Demo Operator) | Fleet overview, priority queue triage, work order dispatch. |
| `MAINTENANCE_LEAD` | `lead@svaraflow.demo` | Vikram Rao (Demo Lead) | Baseline sample approvals, technician assignment, repair sign-off. |
| `ADMINISTRATOR` | `admin@svaraflow.demo` | Admin User (Demo) | User management, RBAC configuration, audit logs, priority weights. |

---

## 3. Seeded Demonstration Assets & Historical Inspections

### Asset Inventory Summary

| Pump Code | Asset Name | Location | Dependency | Storage Buffer | Simulated Condition | Initial Status |
|---|---|---|---|---|---|---|
| **`P-014`** | North Hamlet Booster | Ward 2 — North Hamlet | 380 homes | **0.0 hours** | Progressing bearing fatigue & cavitation | `INSPECTION_REQUIRED` |
| **`P-022`** | East Reservoir Pump | Sector 5 — Overhead Tank | 160 homes | **8.0 hours** | Mild turbulence & flow unbalance | `MONITORING` |
| **`P-031`** | School Road Pump | Ward 7 — School Road | 95 homes | **12.0 hours** | Stable healthy operating baseline | `STABLE` |

### Synthesis & Seeding Execution Details
For each pump asset, the script:
1. Provisions 5 baseline inspections ($10\text{s}$ duration each) capturing healthy acoustic WAVs and 3-axis casing vibration time-series.
2. Extracts 38 Librosa features and 12 vibration features per inspection.
3. Calculates feature mean and std vectors, trains an `IsolationForest` model, and saves the artifact to `storage/models/pump_{id}_v1.pkl`.
4. Creates recent daily monitoring inspections exhibiting the simulated degradation curves.
5. Executes hybrid sensor fusion and calculates 5-factor community priority scores, placing `P-014` at the top of the priority queue with a score of $88.5 / 100$.
