from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from models import Transaction, get_session, Account
from sqlmodel import select
from datetime import datetime
import auth
import classifier

from models import User

router = APIRouter()

class TransactionIn(BaseModel):
    account_id: int
    amount: float
    category: Optional[str] = None
    note: Optional[str] = None
    date: Optional[datetime] = None

@router.get("/", response_model=List[Transaction])
def list_transactions(current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        # get the user's account ids
        account_ids = session.exec(select(Account.id).where(Account.user_id == current_user.id)).all()
        if not account_ids:
            return []
        statement = select(Transaction).where(Transaction.account_id.in_(account_ids))
        return session.exec(statement).all()

@router.post("/", response_model=Transaction)
def create_transaction(data: TransactionIn, current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        acc = session.get(Account, data.account_id)
        if not acc or acc.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Account not found or not owned by user")
        # classify if category not provided
        final_category = data.category or classifier.classify(data.note)
        t = Transaction(account_id=data.account_id, amount=data.amount, category=final_category, note=data.note, date=(data.date or datetime.utcnow()))
        session.add(t)
        session.commit()
        session.refresh(t)
        return t
