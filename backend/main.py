from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.middleware.gzip import GZipMiddleware
import models, auth, accounts, transactions, statement_processing
from config import get_settings
import time
import logging

settings = get_settings()

app = FastAPI(
    title="Finance App API",
    description="Production-ready Finance Tracking API",
    version="1.0.0",
    docs_url="/docs" if settings.ENV == "development" else None,  # Disable docs in production
    redoc_url="/redoc" if settings.ENV == "development" else None
)

# Set up logging
logging.basicConfig(
    level=logging.INFO if settings.ENV == "production" else logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# CORS configuration from settings
origins = settings.CORS_ORIGINS

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth")
app.include_router(accounts.router, prefix="/accounts")
app.include_router(transactions.router, prefix="/transactions")
app.include_router(statement_processing.router)

@app.on_event("startup")
def on_startup():
    models.init_db()

# Add GZip compression
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Add request timing middleware
@app.middleware("http")
async def add_timing_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    return response

# Global error handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global error handler caught: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": str(exc) if settings.ENV == "development" else "An unexpected error occurred"
        }
    )

@app.get("/")
async def root():
    return {
        "message": "Finance App API",
        "version": "1.0.0",
        "env": settings.ENV
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "env": settings.ENV
    }
