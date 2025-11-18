from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from models import Account, get_session, User
from sqlmodel import select
import logging

import auth

# Configure logging
logger = logging.getLogger(__name__)

router = APIRouter()

class AccountIn(BaseModel):
    name: str
    currency: str = "USD"

@router.get("/", response_model=List[Account])
def list_accounts(current_user: User = Depends(auth.get_current_user)):
    logger.info("Fetching all accounts")
    with get_session() as session:
        statement = select(Account).where(Account.user_id == current_user.id)
        results = session.exec(statement).all()
        logger.info(f"Found {len(results)} accounts")
        return results

@router.post("/", response_model=Account)
def create_account(data: AccountIn, current_user: User = Depends(auth.get_current_user)):
    logger.info(f"Creating new account: {data.name}")
    acc = Account(user_id=current_user.id, name=data.name, currency=data.currency)
    with get_session() as session:
        session.add(acc)
        session.commit()
        session.refresh(acc)
        logger.info(f"Account created successfully with ID: {acc.id}")
        return acc

@router.delete("/{account_id}")
def delete_account(account_id: int, current_user: User = Depends(auth.get_current_user)):
    logger.info(f"Deleting account with ID: {account_id}")
    with get_session() as session:
        account = session.get(Account, account_id)
        if not account or account.user_id != current_user.id:
            logger.error(f"Account with ID {account_id} not found")
            raise HTTPException(status_code=404, detail="Account not found")

        session.delete(account)
        session.commit()
        logger.info(f"Account {account_id} deleted successfully")
        return {"message": "Account deleted successfully"}
