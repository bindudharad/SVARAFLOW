from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import assets, auth, inspections, operations
from app.core.config import get_settings
from app.database.session import Base, engine
import app.models  # noqa: F401

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist in development; in production use `alembic upgrade head`.
    Base.metadata.create_all(bind=engine)
    settings.storage_root.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="SVARAFLOW API",
    description=(
        "Smartphone-based acoustic intelligence platform for community water pump anomaly screening "
        "and maintenance prioritization — Team FOXGLITCH | Prasunex Innovathon 2026."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(assets.router, prefix=prefix)
app.include_router(inspections.router, prefix=prefix)
app.include_router(operations.router, prefix=prefix)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "svaraflow-api", "version": "1.0.0"}
