# Backend Architecture Specification — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/`, FastAPI Routers, SQLAlchemy Models  

---

## 1. Backend Technology Stack

- **Framework:** FastAPI 0.115.6 (Asynchronous ASGI Python web framework).
- **Runtime:** Python 3.10+ (Verified on Python 3.10.11).
- **ORM & Database:** SQLAlchemy 2.0.36 + Alembic 1.14.0.
- **Data Validation & Serialization:** Pydantic v2.10.3 (Strict schema validation).
- **Security:** PyJWT 2.10.1 + Passlib (BCrypt password hashing algorithm).
- **Signal Processing:** Librosa 0.10.2, NumPy 1.26.4, SciPy 1.14.1, SoundFile 0.12.1.
- **Machine Learning:** Scikit-learn 1.6.0 (IsolationForest, StandardScaler).

---

## 2. Code Organization & Modular Structure

```text
apps/api/app/
├── api/
│   ├── deps.py             # Dependency injection: get_current_user, require_roles, log_audit
│   └── routes/
│       ├── auth.py         # POST /auth/login, POST /auth/register, GET /auth/me
│       ├── assets.py       # CRUD /assets, /assets/{id}/baseline, /baseline/approve
│       ├── inspections.py  # GET /inspections, POST /audio/upload, GET /audio/{id}/file
│       └── operations.py   # /anomalies, /priority-queue, /work-orders, /dashboard/summary, /settings
├── audio/
│   └── pipeline.py         # Resampling, quality checks, 38 Librosa feature extraction, spectrograms
├── core/
│   ├── config.py           # BaseSettings reading from environment variables
│   └── security.py         # JWT creation, token decoding, BCrypt password hashing
├── database/
│   └── session.py          # SQLAlchemy engine, SessionLocal, get_db generator
├── ml/
│   ├── anomaly.py          # Isolation Forest model training and acoustic z-score evaluation
│   └── hybrid.py           # Multi-modal sensor fusion engine (audio + vibration)
├── models/
│   ├── __init__.py         # Re-export of all 17 models
│   └── models.py           # SQLAlchemy declarative entity definitions
├── priority/
│   └── engine.py           # 5-factor community impact priority scoring algorithm
├── schemas/
│   └── schemas.py          # Pydantic request and response models
├── services/
│   └── storage.py          # LocalStorageProvider and abstract StorageProvider interface
└── vibration/
    └── pipeline.py         # Accelerometer gravity detrending, temporal stats, and FFT spectrum
```

---

## 3. Request Lifecycle & Dependency Injection

Every API request follows a strict dependency injection chain:

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant ASGI as FastAPI / Uvicorn
    participant CORS as CORSMiddleware
    participant Route as Endpoint Router
    participant Dep as Dependencies (deps.py)
    participant DB as SessionLocal (get_db)
    participant Core as Signal Processing / ML Core
    participant DBStore as PostgreSQL / SQLite

    Client->>ASGI: HTTP Request with Bearer Token
    ASGI->>CORS: Validate Origin & Headers
    CORS->>Route: Match URL Path & HTTP Method
    Route->>Dep: get_db() -> Yield DB Session
    Route->>Dep: get_current_user() -> Decode JWT & Fetch User
    Route->>Dep: require_roles() -> Verify RBAC Authorization
    Route->>Core: Execute Business Logic / Signal Processing
    Core->>DBStore: Read/Write Entities via ORM
    Route-->>Client: Return Pydantic Serialized JSON (HTTP 200/201)
```

---

## 4. Key Design Patterns Implemented

### 4.1 Dependency Injection (`apps/api/app/api/deps.py`)
- `get_db()`: Yields an isolated SQLAlchemy session per request and guarantees cleanup in a `finally:` block.
- `get_current_user()`: Validates the stateless JWT `Authorization: Bearer <token>` header, decodes user ID, and injects the authenticated `User` model into route handlers.
- `require_roles(UserRole.ADMINISTRATOR, ...)`: Reusable decorator enforcing RBAC permission checks before route execution.

### 4.2 Storage Provider Abstraction (`apps/api/app/services/storage.py`)
Audio files are managed through an abstract interface:
```python
class StorageProvider(ABC):
    @abstractmethod
    def save_bytes(self, subfolder: str, filename: str, data: bytes) -> str: ...
    @abstractmethod
    def read_bytes(self, storage_key: str) -> bytes: ...
    @abstractmethod
    def delete(self, storage_key: str) -> None: ...
```
This isolates file system dependencies, allowing seamless switching from local disk (`storage/audio`) to cloud object storage (AWS S3) without altering inspection routes.

### 4.3 Lifespan Management (`apps/api/app/main.py`)
Database tables and local storage directories are automatically provisioned during application startup:
```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    settings.storage_root.mkdir(parents=True, exist_ok=True)
    yield
```
This guarantees zero-configuration setup for local development while allowing standard Alembic migrations in production environments.
