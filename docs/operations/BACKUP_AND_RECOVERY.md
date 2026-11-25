# Backup, Recovery & Disaster Planning — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Backup Strategy Overview

SVARAFLOW maintains two categories of persistent data that require coordinated backup:
1. **Relational Database:** Tabular asset metadata, inspection headers, quality scores, feature vectors, baseline records, and work orders.
2. **Audio File Store & ML Models:** Physical audio files in `storage/audio/` and trained baseline pickle models in `storage/models/`.

---

## 2. Backup Procedures (PowerShell & Linux)

### 2.1 SQLite Development Backup
If running SQLite (`DATABASE_URL=sqlite:///./svaraflow.db`):
```powershell
# Create dated backup directory
$BackupDir = "backups\$(Get-Date -Format 'yyyy-MM-dd_HH-mm')"
New-Item -ItemType Directory -Force -Path $BackupDir

# Copy SQLite database file using VACUUM INTO for consistency
sqlite3 svaraflow.db "VACUUM INTO '$BackupDir\svaraflow.db'"

# Synchronize storage directory
Copy-Item -Recurse -Force storage "$BackupDir\storage"
```

### 2.2 PostgreSQL Production Backup
If running PostgreSQL via Docker Compose:
```bash
# Execute pg_dump from within container
docker exec -t svaraflow-postgres pg_dump -U svaraflow svaraflow | gzip > /backups/svaraflow_db_$(date +%Y%m%d_%H%M%S).sql.gz

# Synchronize audio storage to S3 or secondary volume
aws s3 sync /app/storage s3://svaraflow-backups/storage/
```

---

## 3. Disaster Recovery Protocol

In the event of total server drive corruption:
1. **Provision New Host:** Clone repository and install Docker / Python runtime.
2. **Restore Relational Database:**
   ```bash
   gunzip < /backups/svaraflow_db_latest.sql.gz | docker exec -i svaraflow-postgres psql -U svaraflow -d svaraflow
   ```
3. **Restore Audio & Models:**
   ```bash
   aws s3 sync s3://svaraflow-backups/storage/ /app/storage/
   ```
4. **Boot API Service:** Start FastAPI containers. Database integrity check runs on startup via lifespan handler.
