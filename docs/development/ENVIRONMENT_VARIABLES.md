# Environment Variables Reference — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against `apps/api/app/core/config.py`  
**Last Updated:** 2026-11-25  

---

## 1. Backend Environment Variables (`apps/api/.env` or root `.env`)

| Variable Name | Type | Default Value | Description |
|---|---|---|---|
| `APP_NAME` | String | `SVARAFLOW` | Application display name. |
| `APP_ENV` | String | `development` | Environment mode (`development`, `staging`, `production`). |
| `DEBUG` | Boolean | `true` | Enables verbose FastAPI debug logging. |
| `API_V1_PREFIX` | String | `/api` | Base URL path prefix for all REST routes. |
| `SECRET_KEY` | String | `dev-secret-key...` | Cryptographic secret for signing JWT bearer tokens. In production, generate via `python -c "import secrets; print(secrets.token_urlsafe(32))"`. |
| `ALGORITHM` | String | `HS256` | JWT signature algorithm. |
| `ACCESS_TOKEN_EXPIRE_MINUTES`| Integer | `480` | Token validity window (8 hours). |
| `DATABASE_URL` | String | `sqlite:///./svaraflow.db` | SQLAlchemy connection string. Use `postgresql+psycopg2://...` for PostgreSQL. |
| `STORAGE_BACKEND` | String | `local` | Audio file storage backend (`local` or `s3`). |
| `LOCAL_STORAGE_PATH` | String | `./storage/audio` | Root directory for audio files and ML models. |
| `MAX_AUDIO_FILE_SIZE_MB` | Integer | `25` | Maximum upload size in megabytes. |
| `AUDIO_RETENTION_DAYS` | Integer | `365` | Data retention policy for raw audio files. |
| `TARGET_SAMPLE_RATE` | Integer | `22050` | Standardized audio resampling rate (Hz). |
| `MIN_RECORDING_DURATION_SEC` | Float | `3.0` | Minimum recording duration before rejection. |
| `RECOMMENDED_DURATION_SEC` | Float | `10.0` | Target countdown duration for inspections. |
| `PROVISIONAL_BASELINE_MIN_SAMPLES` | Integer | `5` | Required approved samples to activate baseline model. |
| `CORS_ORIGINS` | JSON List | `["http://localhost:3000"]` | Allowed HTTP origins for web clients. |

---

## 2. Frontend Environment Variables (`apps/web/.env.local`)

| Variable Name | Type | Default Value | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | String | `http://localhost:8000/api` | Base REST endpoint for the backend service. |
| `NEXT_PUBLIC_APP_NAME` | String | `SVARAFLOW` | Branding title displayed in the browser navigation bar. |
