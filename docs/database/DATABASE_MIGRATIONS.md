# Database Migrations with Alembic — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/alembic.ini`, `apps/api/migrations/`  

---

## 1. Migration Architecture & Alembic Setup

SVARAFLOW uses **Alembic** to manage relational schema versioning and database migrations.

### Configuration (`apps/api/alembic.ini`)
```ini
[alembic]
script_location = migrations
prepend_sys_path = .
version_path_separator = os
sqlalchemy.url = postgresql+psycopg2://svaraflow:svaraflow_dev_password@localhost:5432/svaraflow
```

The migration harness in `apps/api/migrations/env.py` binds to the declarative metadata in `app.models`:
```python
from app.database.session import Base
import app.models  # Ensures all 17 models are discovered

target_metadata = Base.metadata
```

---

## 2. Common Migration Workflows

All commands should be executed from the `apps/api` working directory with the virtual environment activated:

### 2.1 Generating a New Migration Revision
Whenever models in `app/models/models.py` are modified (e.g., adding an index or new column):
```powershell
cd apps\api
alembic revision --autogenerate -m "add_vibration_recordings_and_features"
```
Alembic detects differences between the current database schema and the SQLAlchemy model declarations and generates a new script in `apps/api/migrations/versions/`.

### 2.2 Applying Migrations
To upgrade the database to the latest revision:
```powershell
cd apps\api
alembic upgrade head
```

### 2.3 Rolling Back a Migration
To step back one revision:
```powershell
cd apps\api
alembic downgrade -1
```

---

## 3. Production vs. Development Table Provisioning

- **Development Mode:** `apps/api/app/main.py` includes `Base.metadata.create_all(bind=engine)` inside the FastAPI lifespan handler. In local development (especially when running on SQLite), tables are created automatically on server startup without requiring manual migration commands.
- **Production Mode:** In containerized deployments (Docker), database evolution is executed via `alembic upgrade head` before booting Uvicorn workers.
