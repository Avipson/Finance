from sqlmodel import Field, SQLModel, create_engine, Session, select
from typing import Optional, List
from datetime import datetime
from constants import PaymentMethod, TransactionType, DEFAULT_CURRENCY, DEFAULT_PAYMENT_METHOD, DEFAULT_TRANSACTION_TYPE
from config import get_settings
import logging
from sqlalchemy.pool import QueuePool
from sqlalchemy import text, inspect

settings = get_settings()

# Configure SQLAlchemy engine with connection pooling
if settings.ENV == "production":
    engine = create_engine(
        settings.DATABASE_URL,
        echo=False,
        poolclass=QueuePool,
        pool_size=5,  # Number of permanent connections
        max_overflow=10,  # Number of connections that can be created above pool_size
        pool_timeout=30,  # Seconds to wait before giving up on getting a connection
        pool_recycle=1800,  # Recycle connections after 30 minutes
        pool_pre_ping=True,  # Ensure connections are alive
    )
else:
    engine = create_engine(settings.DATABASE_URL, echo=False)

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True)
    firebase_uid: Optional[str] = Field(default=None, index=True, unique=True)
    hashed_password: Optional[str] = None
    default_payment_method: PaymentMethod = Field(default=DEFAULT_PAYMENT_METHOD)
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Account(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(index=True)
    name: str
    currency: str = Field(default=DEFAULT_CURRENCY)
    created_at: datetime = Field(default_factory=datetime.utcnow)

class PaymentMethodDetails(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(index=True)
    method_type: PaymentMethod
    name: str  # e.g., "HDFC Credit Card", "SBI UPI", etc.
    details: Optional[str] = None  # Additional details if needed
    is_default: bool = Field(default=False)

class Transaction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    account_id: int = Field(index=True)
    amount: float
    transaction_type: TransactionType = Field(default=DEFAULT_TRANSACTION_TYPE)
    category: Optional[str] = None
    payment_method_id: Optional[int] = Field(default=None, foreign_key="paymentmethoddetails.id")
    note: Optional[str] = None
    date: datetime = Field(default_factory=datetime.utcnow)


def init_db():
    SQLModel.metadata.create_all(engine)
    _ensure_user_schema()


def get_session():
    return Session(engine)


def _ensure_user_schema():
    with engine.connect() as connection:
        inspector = inspect(connection)
        user_columns = {column["name"]: column for column in inspector.get_columns("user")}

    if "firebase_uid" not in user_columns:
        logging.info("Adding firebase_uid column to user table")
        with engine.begin() as connection:
            connection.execute(text('ALTER TABLE "user" ADD COLUMN firebase_uid VARCHAR'))
        with engine.begin() as connection:
            connection.execute(text('CREATE UNIQUE INDEX IF NOT EXISTS ix_user_firebase_uid ON "user" (firebase_uid)'))

    hashed_password_column = user_columns.get("hashed_password")
    if hashed_password_column and not hashed_password_column.get("nullable", True):
        logging.info("Making hashed_password column nullable for Firebase users")
        with engine.begin() as connection:
            connection.execute(text('ALTER TABLE "user" ALTER COLUMN hashed_password DROP NOT NULL'))
