from abc import ABC, abstractmethod
from pathlib import Path
import re
import uuid

from app.core.config import get_settings

settings = get_settings()

SAFE_FILENAME_RE = re.compile(r"[^a-zA-Z0-9._-]")


def sanitize_filename(filename: str) -> str:
    base = Path(filename).name
    cleaned = SAFE_FILENAME_RE.sub("_", base)
    return cleaned[:120] if cleaned else "recording.wav"


class StorageProvider(ABC):
    """Abstract storage backend allowing local disk in dev and S3-compatible object storage in prod."""

    @abstractmethod
    def save_bytes(self, subdir: str, filename: str, data: bytes) -> str:
        raise NotImplementedError

    @abstractmethod
    def get_path(self, storage_key: str) -> Path:
        raise NotImplementedError

    @abstractmethod
    def read_bytes(self, storage_key: str) -> bytes:
        raise NotImplementedError

    @abstractmethod
    def delete(self, storage_key: str) -> None:
        raise NotImplementedError


class LocalStorageProvider(StorageProvider):
    def __init__(self, root: Path):
        self.root = root.resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def save_bytes(self, subdir: str, filename: str, data: bytes) -> str:
        safe_name = sanitize_filename(filename)
        unique_name = f"{uuid.uuid4().hex}_{safe_name}"
        target_dir = (self.root / subdir).resolve()
        if not str(target_dir).startswith(str(self.root)):
            raise ValueError("Invalid storage subdirectory")
        target_dir.mkdir(parents=True, exist_ok=True)
        target_file = target_dir / unique_name
        target_file.write_bytes(data)
        return f"{subdir}/{unique_name}"

    def get_path(self, storage_key: str) -> Path:
        candidate = (self.root / storage_key).resolve()
        if not str(candidate).startswith(str(self.root)):
            raise ValueError("Invalid storage key")
        return candidate

    def read_bytes(self, storage_key: str) -> bytes:
        return self.get_path(storage_key).read_bytes()

    def delete(self, storage_key: str) -> None:
        path = self.get_path(storage_key)
        if path.exists():
            path.unlink()


def get_storage_provider() -> StorageProvider:
    # Future: return S3StorageProvider when settings.STORAGE_BACKEND == "s3"
    return LocalStorageProvider(settings.storage_root)
