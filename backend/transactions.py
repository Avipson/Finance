from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
from models import Transaction, get_session, Account
from sqlmodel import select
from datetime import datetime
import classifier

router = APIRouter()

class TransactionIn(BaseModel):
    account_id: int
    amount: float
    category: Optional[str] = None
    note: Optional[str] = None
    date: Optional[datetime] = None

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
