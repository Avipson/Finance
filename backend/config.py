from pydantic_settings import BaseSettings
from functools import lru_cache
import os

class Settings(BaseSettings):
    ENV: str = os.getenv("ENV", "development")
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://finance_db_imzf_user:w26aim4s5t2Sr4JWcDhCwpBk3M7kbDDo@dpg-d4di5v4hg0os73dka940-a.oregon-postgres.render.com/finance_db_imzf"
    )
    CORS_ORIGINS: list = [ 
        "http://localhost:5173",  # Development
        "http://localhost:3000",  # Production build locally
        "https://your-production-domain.com"  # Add your production domain
    ]
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "your-secret-key-for-development")
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()