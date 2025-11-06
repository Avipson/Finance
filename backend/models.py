from sqlmodel import Field, SQLModel, create_engine, Session, select
from typing import Optional, List
from datetime import datetime
from constants import PaymentMethod, TransactionType, DEFAULT_CURRENCY, DEFAULT_PAYMENT_METHOD, DEFAULT_TRANSACTION_TYPE

DATABASE_URL = "sqlite:///./data.db"
engine = create_engine(DATABASE_URL, echo=False)

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True)
    hashed_password: str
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


def get_session():
    return Session(engine)
