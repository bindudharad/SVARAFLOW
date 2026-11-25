# Deployment Architecture & DevOps — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Infrastructure Code  
**Last Updated:** 2026-11-25  
**Source of Information:** `infrastructure/docker-compose.yml`, `apps/api/Dockerfile`, `.env.example`  

---

## 1. Containerized Deployment Topology

For multi-node municipal deployments, SVARAFLOW is containerized using Docker and orchestrated via Docker Compose:

```mermaid
graph TD
    subgraph Host [Linux / Cloud Server Environment]
        Proxy[Reverse Proxy Nginx / Caddy :443]
        
        subgraph DockerCompose [Docker Compose Network]
            Web[Next.js 15 Web Container :3000]
            API[FastAPI Container :8000]
            Postgres[(PostgreSQL 16 Container :5432)]
            StorageVol[(svaraflow_pgdata & storage_vol)]
        end
    end

    UserMobile[Field Technician Phone] -->|HTTPS :443| Proxy
    UserDesktop[Control Room Workstation] -->|HTTPS :443| Proxy
    Proxy --> Web & API
    Web -->|Internal Network / API| API
    API -->|TCP / Port 5432| Postgres
    Postgres --> StorageVol
    API --> StorageVol
```

---

## 2. Infrastructure Configuration Files

### 2.1 Docker Compose Specification (`infrastructure/docker-compose.yml`)
```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: svaraflow-postgres
    environment:
      POSTGRES_USER: svaraflow
      POSTGRES_PASSWORD: svaraflow_dev_password
      POSTGRES_DB: svaraflow
    ports:
      - "5432:5432"
    volumes:
      - svaraflow_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U svaraflow"]
      interval: 5s
      timeout: 5s
      retries: 5

  api:
    build:
      context: ../apps/api
      dockerfile: Dockerfile
    container_name: svaraflow-api
    env_file:
      - ../.env
    environment:
      DATABASE_URL: postgresql+psycopg2://svaraflow:svaraflow_dev_password@postgres:5432/svaraflow
    ports:
      - "8000:8000"
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - ../storage:/app/storage

volumes:
  svaraflow_pgdata:
```

### 2.2 FastAPI Container Dockerfile (`apps/api/Dockerfile`)
```dockerfile
FROM python:3.10-slim

WORKDIR /app

# Install system audio libraries (libsndfile for SoundFile/Librosa)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libsndfile1 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## 3. Deployment Environments

| Environment | Database Engine | Audio Storage | Host Operating System | Purpose |
|---|---|---|---|---|
| **Local Development** | SQLite (`svaraflow.db`) | Local directory (`./storage/audio`) | Windows 11 / macOS / Linux | Rapid developer testing, zero Docker requirement |
| **Docker Development** | PostgreSQL 16 Alpine | Mounted Docker volume | Docker Desktop / WSL2 | Mirroring containerized production behavior |
| **Production Municipal Cloud** | Managed PostgreSQL (RDS/Cloud SQL) | Cloud Object Store (AWS S3) | Ubuntu LTS 24.04 Linux | Secure, highly available municipal service |
