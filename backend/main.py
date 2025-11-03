from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import models, auth, accounts, transactions

app = FastAPI(title="Finance App API")

# CORS - allow local frontend (Vite default port) and localhost generally for dev
origins = [
    "http://localhost",
    "http://localhost:5173",
    "http://127.0.0.1",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]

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

@app.on_event("startup")
def on_startup():
    models.init_db()

@app.get("/")
def root():
    return {"message": "Finance App API - MVP"}
