from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from .models import Budget, get_session
from sqlmodel import select
from . import auth
from .models import User
from datetime import datetime

router = APIRouter()

class BudgetIn(BaseModel):
    category: str
    amount: float
    period: str = "monthly"  # monthly, yearly
    start_date: datetime

class BudgetWithSpending(BaseModel):
    id: int
    category: str
    amount: float
    period: str
    start_date: datetime
    current_spending: float
    remaining: float

@router.get("/", response_model=List[BudgetWithSpending])
def list_budgets(current_user: User = Depends(auth.get_current_user)):
    with get_session() as session:
        # Get all budgets
        statement = select(Budget).where(Budget.user_id == current_user.id)
        budgets = session.exec(statement).all()
        
        # For each budget, calculate current spending
        result = []
        for budget in budgets:
            # Get spending for this category in the current period
            # This is a simplified version - you might want to add proper date filtering
            from .models import Transaction, Account
            acc_statement = select(Account.id).where(Account.user_id == current_user.id)
            account_ids = session.exec(acc_statement).all()
            
            tx_statement = select(Transaction).where(
                Transaction.account_id.in_(account_ids),
                Transaction.category == budget.category
            )
            transactions = session.exec(tx_statement).all()
            
            current_spending = sum(t.amount for t in transactions)
            remaining = budget.amount - current_spending
            
            result.append(BudgetWithSpending(
                id=budget.id,
                category=budget.category,
                amount=budget.amount,
                period=budget.period,
                start_date=budget.start_date,
                current_spending=current_spending,
                remaining=remaining
            ))
            
        return result

@router.post("/", response_model=Budget)
def create_budget(data: BudgetIn, current_user: User = Depends(auth.get_current_user)):
    budget = Budget(
        user_id=current_user.id,
        category=data.category,
        amount=data.amount,
        period=data.period,
        start_date=data.start_date
    )
    with get_session() as session:
        session.add(budget)
        session.commit()
        session.refresh(budget)
        return budget