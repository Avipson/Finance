from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from models import Transaction, PaymentMethodDetails, get_session, Account
from constants import PaymentMethod, TransactionType, DEFAULT_CATEGORIES
from sqlmodel import select
from datetime import datetime
import classifier

router = APIRouter()

class TransactionIn(BaseModel):
    account_id: int
    amount: float
    transaction_type: TransactionType = TransactionType.DEBIT
    category: Optional[str] = None
    payment_method_id: Optional[int] = None
    note: Optional[str] = None
    date: Optional[datetime] = None

class PaymentMethodIn(BaseModel):
    method_type: PaymentMethod
    name: str
    details: Optional[str] = None
    is_default: bool = False

@router.get("/categories")
def get_categories():
    return DEFAULT_CATEGORIES

@router.get("/payment-methods", response_model=List[PaymentMethodDetails])
def list_payment_methods():
    with get_session() as session:
        statement = select(PaymentMethodDetails)
        return session.exec(statement).all()

@router.post("/payment-methods", response_model=PaymentMethodDetails)
def create_payment_method(data: PaymentMethodIn):
    payment_method = PaymentMethodDetails(
        user_id=1,  # Using default user
        method_type=data.method_type,
        name=data.name,
        details=data.details,
        is_default=data.is_default
    )
    with get_session() as session:
        if data.is_default:
            # Clear other default methods of the same type
            existing_defaults = session.exec(
                select(PaymentMethodDetails)
                .where(PaymentMethodDetails.user_id == 1)
                .where(PaymentMethodDetails.method_type == data.method_type)
                .where(PaymentMethodDetails.is_default == True)
            ).all()
            for default in existing_defaults:
                default.is_default = False
                session.add(default)
        
        session.add(payment_method)
        session.commit()
        session.refresh(payment_method)
        return payment_method

@router.get("/", response_model=List[Transaction])
def list_transactions():
    with get_session() as session:
        statement = select(Transaction)
        return session.exec(statement).all()

@router.post("/", response_model=Transaction)
def create_transaction(data: TransactionIn):
    with get_session() as session:
        # classify if category not provided
        final_category = data.category or classifier.classify(data.note)
        t = Transaction(account_id=data.account_id, amount=data.amount, category=final_category, note=data.note, date=(data.date or datetime.utcnow()))
        session.add(t)
        session.commit()
        session.refresh(t)
        return t


@router.delete("/{transaction_id}")
def delete_transaction(transaction_id: int):
    with get_session() as session:
        t = session.get(Transaction, transaction_id)
        if not t:
            raise HTTPException(status_code=404, detail="Transaction not found")
        session.delete(t)
        session.commit()
        return {"ok": True}
