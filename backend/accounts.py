from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from models import Account, get_session
from sqlmodel import select

router = APIRouter()

class AccountIn(BaseModel):
    name: str
    currency: str = "USD"

@router.get("/", response_model=List[Account])
def list_accounts():
    with get_session() as session:
        statement = select(Account)
        results = session.exec(statement).all()
        return results

@router.post("/", response_model=Account)
def create_account(data: AccountIn):
    acc = Account(user_id=1, name=data.name, currency=data.currency)  # Using default user_id
    with get_session() as session:
        session.add(acc)
        session.commit()
        session.refresh(acc)
        return acc
