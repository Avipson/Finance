from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from models import Transaction, PaymentMethodDetails, get_session, Account, User
from constants import PaymentMethod, TransactionType, DEFAULT_CATEGORIES
from sqlmodel import select
from datetime import datetime
import classifier
import auth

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


class PaymentMethodUpdate(BaseModel):
    name: Optional[str] = None
    details: Optional[str] = None
    is_default: Optional[bool] = None

@router.get("/categories")
def get_categories():
    return DEFAULT_CATEGORIES

@router.get("/payment-methods", response_model=List[PaymentMethodDetails])
def list_payment_methods(current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        statement = select(PaymentMethodDetails).where(PaymentMethodDetails.user_id == current_user.id)
        return session.exec(statement).all()

@router.post("/payment-methods", response_model=PaymentMethodDetails)
def create_payment_method(data: PaymentMethodIn, current_user: User = Depends(auth.get_current_user)):
    payment_method = PaymentMethodDetails(
        user_id=current_user.id,
        method_type=data.method_type,
        name=data.name,
        details=data.details,
        is_default=data.is_default
    )
    with get_session() as session:
        if data.is_default:
            existing_defaults = session.exec(
                select(PaymentMethodDetails)
                .where(PaymentMethodDetails.user_id == current_user.id)
                .where(PaymentMethodDetails.is_default == True)
            ).all()
            for default in existing_defaults:
                default.is_default = False
                session.add(default)
        
        session.add(payment_method)
        session.commit()
        session.refresh(payment_method)
        return payment_method


@router.patch("/payment-methods/{method_id}", response_model=PaymentMethodDetails)
def update_payment_method(method_id: int, data: PaymentMethodUpdate, current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        payment_method = session.get(PaymentMethodDetails, method_id)
        if not payment_method or payment_method.user_id != current_user.id:
            raise HTTPException(status_code=404, detail="Payment method not found")

        if data.is_default:
            existing_defaults = session.exec(
                select(PaymentMethodDetails)
                .where(PaymentMethodDetails.user_id == current_user.id)
                .where(PaymentMethodDetails.is_default == True)
            ).all()
            for default in existing_defaults:
                default.is_default = False
                session.add(default)

        if data.name is not None:
            payment_method.name = data.name
        if data.details is not None:
            payment_method.details = data.details
        if data.is_default is not None:
            payment_method.is_default = data.is_default

        session.add(payment_method)
        session.commit()
        session.refresh(payment_method)
        return payment_method


@router.delete("/payment-methods/{method_id}")
def delete_payment_method(method_id: int, current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        payment_method = session.get(PaymentMethodDetails, method_id)
        if not payment_method or payment_method.user_id != current_user.id:
            raise HTTPException(status_code=404, detail="Payment method not found")

        # Remove references from transactions
        transactions = session.exec(
            select(Transaction).where(Transaction.payment_method_id == payment_method.id)
        ).all()
        for transaction in transactions:
            transaction.payment_method_id = None
            session.add(transaction)

        session.delete(payment_method)
        session.commit()
        return {"ok": True}

@router.get("/", response_model=List[Transaction])
def list_transactions(current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        statement = (
            select(Transaction)
            .join(Account, Account.id == Transaction.account_id)
            .where(Account.user_id == current_user.id)
        )
        return session.exec(statement).all()

@router.post("/", response_model=Transaction)
def create_transaction(data: TransactionIn, current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        account = session.get(Account, data.account_id)
        if not account or account.user_id != current_user.id:
            raise HTTPException(status_code=404, detail="Account not found")

        payment_method_id = data.payment_method_id
        if payment_method_id is not None:
            payment_method = session.get(PaymentMethodDetails, payment_method_id)
            if not payment_method or payment_method.user_id != current_user.id:
                raise HTTPException(status_code=404, detail="Payment method not found")

        # classify if category not provided
        final_category = data.category or classifier.classify(data.note)
        t = Transaction(
            account_id=account.id,
            amount=data.amount,
            transaction_type=data.transaction_type,
            category=final_category,
            payment_method_id=payment_method_id,
            note=data.note,
            date=(data.date or datetime.utcnow())
        )
        session.add(t)
        session.commit()
        session.refresh(t)
        return t


@router.delete("/{transaction_id}")
def delete_transaction(transaction_id: int, current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        t = session.get(Transaction, transaction_id)
        if not t:
            raise HTTPException(status_code=404, detail="Transaction not found")

        account = session.get(Account, t.account_id)
        if not account or account.user_id != current_user.id:
            raise HTTPException(status_code=404, detail="Transaction not found")

        session.delete(t)
        session.commit()
        return {"ok": True}
