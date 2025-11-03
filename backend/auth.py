from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from models import User, get_session
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from sqlmodel import select
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional

router = APIRouter()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "dev-secret-key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60*24

class RegisterIn(BaseModel):
    email: str
    password: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"

@router.post("/register")
def register(data: RegisterIn):
    with get_session() as session:
        statement = select(User).where(User.email == data.email)
        existing = session.exec(statement).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        user = User(email=data.email, hashed_password=pwd_context.hash(data.password))
        session.add(user)
        session.commit()
        session.refresh(user)
        return {"id": user.id, "email": user.email}

@router.post("/login", response_model=TokenOut)
def login(data: RegisterIn):
    with get_session() as session:
        statement = select(User).where(User.email == data.email)
        user = session.exec(statement).first()
        if not user or not pwd_context.verify(data.password, user.hashed_password):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        to_encode = {"sub": str(user.id), "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)}
        token = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
        return {"access_token": token}


# Security utilities
bearer_scheme = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> User:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid authentication token")
    user_id: Optional[str] = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    with get_session() as session:
        user = session.get(User, int(user_id))
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
