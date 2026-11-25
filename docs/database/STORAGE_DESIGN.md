# Storage Design & File Architecture — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/services/storage.py`, `app/core/config.py`  

---

## 1. Storage Philosophy

Relational databases (PostgreSQL/SQLite) excel at indexed structured metadata, relations, and transactional foreign key integrity. However, storing raw binary audio files ($1–5 \text{ MB}$ each) directly in relational tables as BLOBs bloats database backups, degrades table scanning speeds, and exhausts database connection memory.

SVARAFLOW decouples binary assets from tabular metadata:
- **Tabular Metadata in Database:** Sampling rates, durations, quality metrics, feature vectors, spectrogram matrices, and foreign keys are stored in relational tables.
- **Binary Assets in Object/File Store:** Raw uploaded files, resampled 22,050 Hz PCM mono WAVs, and serialized scikit-learn model artifacts are stored via an abstract `StorageProvider`.
- **Linking Key:** Database entities reference binaries via clean relative storage keys (e.g., `pump_1/processed/demo_base_1_proc.wav`).

```mermaid
graph LR
    subgraph Database [PostgreSQL / SQLite]
        RecTable[audio_recordings Table]
        BaseTable[baseline_versions Table]
    end

    subgraph StorageEngine [StorageProvider Interface]
        Local[LocalStorageProvider]
        S3[S3StorageProvider]
    end

    subgraph FileSystem [storage/ Directory]
        RawAudio[storage/audio/pump_1/raw/*.wav]
        ProcAudio[storage/audio/pump_1/processed/*.wav]
        Models[storage/models/*.pkl]
    end

    RecTable -->|storage_key & processed_storage_key| StorageEngine
    BaseTable -->|model_artifact_path| StorageEngine
    StorageEngine --> Local
    Local --> RawAudio & ProcAudio & Models
```

---

## 2. Directory Layout & File Organization

The default local storage root is configured via `LOCAL_STORAGE_PATH` in `.env`:

```text
storage/
├── audio/
│   ├── pump_1/
│   │   ├── raw/                 # Original uploads as submitted by mobile client
│   │   │   ├── capture_176412001.webm
│   │   │   └── demo_base_1.wav
│   │   └── processed/           # Standardized 22.05 kHz mono 16-bit PCM WAVs
│   │       ├── capture_176412001_processed.wav
│   │       └── demo_base_1_proc.wav
│   ├── pump_2/
│   └── pump_3/
└── models/                      # Serialized Isolation Forest model binaries
    ├── pump_1_v1.pkl
    ├── pump_2_v1.pkl
    └── pump_3_v1.pkl
```

---

## 3. Storage Provider Implementation (`apps/api/app/services/storage.py`)

```python
class LocalStorageProvider(StorageProvider):
    def __init__(self, base_path: Path):
        self.base_path = base_path
        self.base_path.mkdir(parents=True, exist_ok=True)

    def save_bytes(self, subfolder: str, filename: str, data: bytes) -> str:
        target_dir = self.base_path / subfolder
        target_dir.mkdir(parents=True, exist_ok=True)
        file_path = target_dir / filename
        file_path.write_bytes(data)
        # Returns relative POSIX storage key
        return f"{subfolder}/{filename}".replace("\\", "/")

    def read_bytes(self, storage_key: str) -> bytes:
        full_path = self.base_path / storage_key
        return full_path.read_bytes()
```

This clean abstraction enables zero-code-change switching to an Amazon S3 / MinIO backend in cloud deployments simply by setting `STORAGE_BACKEND=s3` and supplying S3 credentials in `.env`.
