# SVARAFLOW REST API Documentation

Interactive Swagger UI is served at `http://localhost:8000/api/docs` when the backend is running.

## Endpoint Groups
- **Auth & Users**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/users`, `PUT /api/users/{id}/role`
- **Pump Assets**: `GET/POST /api/assets`, `GET/PUT/DELETE /api/assets/{id}`
- **Baselines**: `GET /api/assets/{id}/baseline`, `POST /api/assets/{id}/baseline`, `POST /api/assets/{id}/baseline/approve`
- **Inspections & Audio**: `GET/POST /api/inspections`, `GET /api/inspections/{id}`, `POST /api/audio/upload`, `POST /api/audio/analyze`, `GET /api/audio/{id}`, `GET /api/audio/{id}/file`, `GET /api/audio/{id}/features`
- **Anomalies & Priority**: `GET /api/anomalies`, `GET /api/assets/{id}/anomalies`, `GET /api/anomalies/{id}`, `GET /api/priority-queue`, `GET /api/priority-assessments/{id}`
- **Work Orders & Verification**: `GET/POST /api/work-orders`, `GET/PUT /api/work-orders/{id}`, `POST /api/work-orders/{id}/assign`, `POST /api/work-orders/{id}/complete`, `POST /api/work-orders/{id}/verify`, `GET /api/work-orders/{id}/comparison`
- **Dashboard & Admin**: `GET /api/dashboard/summary`, `GET /api/dashboard/analytics`, `GET /api/notifications`, `POST /api/notifications/{id}/read`, `GET /api/audit-logs`, `GET/PUT /api/settings`
