from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "SVARAFLOW"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api"

    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    DATABASE_URL: str = "postgresql+psycopg2://svaraflow:svaraflow_dev_password@localhost:5432/svaraflow"

    STORAGE_BACKEND: str = "local"
    LOCAL_STORAGE_PATH: str = "./storage/audio"
    MAX_AUDIO_FILE_SIZE_MB: int = 25
    AUDIO_RETENTION_DAYS: int = 365

    TARGET_SAMPLE_RATE: int = 22050
    MIN_RECORDING_DURATION_SEC: float = 3.0
    RECOMMENDED_DURATION_SEC: float = 10.0
    PROVISIONAL_BASELINE_MIN_SAMPLES: int = 5

    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def storage_root(self) -> Path:
        path = Path(self.LOCAL_STORAGE_PATH)
        path.mkdir(parents=True, exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
