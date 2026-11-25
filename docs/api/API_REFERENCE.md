# REST API Reference Catalog — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/api/routes/` (`auth.py`, `assets.py`, `inspections.py`, `operations.py`)  

---

## 1. Complete Endpoints Catalog

| HTTP Method | Route Endpoint | Required RBAC Roles | Description | Implementation File |
|---|---|---|---|---|
| `GET` | `/health` | Public | System health check and service version. | `app/main.py` |
| `POST` | `/api/auth/register` | Public | Register a new user account. | `routes/auth.py` |
| `POST` | `/api/auth/login` | Public | Authenticate user credentials and issue JWT bearer token. | `routes/auth.py` |
| `GET` | `/api/auth/me` | Authenticated | Retrieve current user profile and role details. | `routes/auth.py` |
| `GET` | `/api/users` | Authenticated | List all active users (filterable by role). | `routes/auth.py` |
| `GET` | `/api/assets` | Authenticated | List all pump assets with operating status. | `routes/assets.py` |
| `POST` | `/api/assets` | Operator, Lead, Admin | Register a new pump asset. | `routes/assets.py` |
| `GET` | `/api/assets/{id}` | Authenticated | Retrieve asset technical specs and assigned technician. | `routes/assets.py` |
| `PUT` | `/api/assets/{id}` | Operator, Lead, Admin | Update pump metadata, coordinates, or dependent households. | `routes/assets.py` |
| `DELETE` | `/api/assets/{id}` | Admin | Delete pump asset (cascade deletes inspections). | `routes/assets.py` |
| `GET` | `/api/assets/{id}/baseline` | Authenticated | Retrieve pump baseline status and version history. | `routes/assets.py` |
| `POST` | `/api/assets/{id}/baseline/approve` | Lead, Admin | Approve inspection samples into active baseline model. | `routes/assets.py` |
| `POST` | `/api/assets/{id}/baseline/recalibrate` | Lead, Admin | Request baseline recalibration cycle. | `routes/assets.py` |
| `GET` | `/api/inspections` | Authenticated | List historical inspections (filterable by pump ID). | `routes/inspections.py` |
| `GET` | `/api/inspections/{id}` | Authenticated | Retrieve inspection details, quality reports, and features. | `routes/inspections.py` |
| `POST` | `/api/audio/upload` | Field Tech, Lead, Admin | Upload 10s audio + vibration inspection payload. | `routes/inspections.py` |
| `GET` | `/api/audio/{id}/file` | Authenticated | Stream original or processed mono WAV file. | `routes/inspections.py` |
| `GET` | `/api/anomalies` | Authenticated | List anomaly events with hybrid scores and explainability. | `routes/operations.py` |
| `GET` | `/api/anomalies/{id}` | Authenticated | Get specific anomaly event details and feature deviations. | `routes/operations.py` |
| `GET` | `/api/priority-queue` | Authenticated | Retrieve 5-factor ranked community priority queue. | `routes/operations.py` |
| `GET` | `/api/work-orders` | Authenticated | List maintenance work orders (filterable by status/priority). | `routes/operations.py` |
| `POST` | `/api/work-orders` | Operator, Lead, Admin | Create a new maintenance work order. | `routes/operations.py` |
| `GET` | `/api/work-orders/{id}` | Authenticated | Retrieve work order details, logs, and verification. | `routes/operations.py` |
| `POST` | `/api/work-orders/{id}/assign` | Operator, Lead, Admin | Assign work order to a certified field technician. | `routes/operations.py` |
| `POST` | `/api/work-orders/{id}/complete` | Technician, Lead, Admin | Submit technician physical observations and repair log. | `routes/operations.py` |
| `POST` | `/api/work-orders/{id}/verify` | Lead, Admin | Submit post-repair verification sign-off. | `routes/operations.py` |
| `GET` | `/api/work-orders/{id}/comparison`| Authenticated | Get Before/After waveforms, spectrograms, & feature deltas. | `routes/operations.py` |
| `GET` | `/api/dashboard/summary` | Authenticated | Retrieve fleet KPI metrics for neumorphic dashboard. | `routes/operations.py` |
| `GET` | `/api/dashboard/analytics` | Authenticated | Retrieve anomaly trends, status distributions, and charts. | `routes/operations.py` |
| `GET` | `/api/notifications` | Authenticated | Retrieve user or broadcast alerts. | `routes/operations.py` |
| `GET` | `/api/settings` | Authenticated | Get system priority weights configuration. | `routes/operations.py` |
| `PUT` | `/api/settings/priority-weights` | Admin | Update system-wide priority weights dynamically. | `routes/operations.py` |
| `GET` | `/api/audit-logs` | Admin | Retrieve immutable governance audit trail. | `routes/operations.py` |
