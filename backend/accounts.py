from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List
from models import Account, get_session
from sqlmodel import select
import auth
from models import User

router = APIRouter()

class AccountIn(BaseModel):
    name: str
    currency: str = "USD"

@router.get("/", response_model=List[Account])
def list_accounts(current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        statement = select(Account).where(Account.user_id == current_user.id)
        results = session.exec(statement).all()
        return results

@router.post("/", response_model=Account)
def create_account(data: AccountIn, current_user: User = Depends(auth.get_current_user)):
    acc = Account(user_id=current_user.id, name=data.name, currency=data.currency)
    with get_session() as session:
        session.add(acc)
        session.commit()
        session.refresh(acc)
        return acc
