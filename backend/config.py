from pydantic_settings import BaseSettings
from functools import lru_cache
import os

class Settings(BaseSettings):
    ENV: str = os.getenv("ENV", "development")
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./data.db" if os.getenv("ENV") == "development" else "postgresql://user:password@localhost/finance"
    )
    CORS_ORIGINS: list = [
        "http://localhost:5173",  # Development
        "http://localhost:3000",  # Production build locally
        "https://your-production-domain.com"  # Add your production domain
    ]
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "your-secret-key-for-development")
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()