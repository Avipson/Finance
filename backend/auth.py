import json
import logging

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt
from passlib.context import CryptContext
from pydantic import BaseModel
from sqlmodel import select
from typing import Optional

import firebase_admin
from firebase_admin import auth as firebase_auth, credentials

from datetime import datetime, timedelta

from config import get_settings
from models import User, get_session

router = APIRouter()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "dev-secret-key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

settings = get_settings()
logger = logging.getLogger(__name__)

firebase_app = None
if settings.FIREBASE_SERVICE_ACCOUNT_JSON:
    try:
        service_account_info = json.loads(settings.FIREBASE_SERVICE_ACCOUNT_JSON)
        cred = credentials.Certificate(service_account_info)
        if not firebase_admin._apps:
            firebase_app = firebase_admin.initialize_app(cred)
        else:
            firebase_app = firebase_admin.get_app()
        logger.info("Firebase Admin initialized for token verification")
    except Exception as exc:
        firebase_app = None
        logger.error("Failed to initialize Firebase Admin: %s", exc)

FIREBASE_AUTH_ENABLED = firebase_app is not None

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
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme)) -> User:
    """Resolve the authenticated user via Firebase ID token when configured.

    Falls back to legacy JWT/session handling for local development when Firebase
    credentials are not available, and ultimately to the default bootstrap user
    for completely auth-free local usage.
    """

    if FIREBASE_AUTH_ENABLED:
        if not credentials or not credentials.credentials:
            raise HTTPException(status_code=401, detail="Authorization header missing")
        return _authenticate_with_firebase(credentials.credentials)

    if credentials and credentials.credentials:
        # Legacy JWT-based auth path for non-Firebase environments
        return _authenticate_with_jwt(credentials.credentials)

    return _get_default_user()


def _authenticate_with_firebase(token: str) -> User:
    try:
        decoded = firebase_auth.verify_id_token(token, app=firebase_app)
    except Exception as exc:
        logger.warning("Firebase token verification failed: %s", exc)
        raise HTTPException(status_code=401, detail="Invalid authentication token")

    firebase_uid = decoded.get("uid")
    if not firebase_uid:
        raise HTTPException(status_code=401, detail="Invalid Firebase token payload")

    email = decoded.get("email") or f"{firebase_uid}@firebase.local"

    with get_session() as session:
        statement = select(User).where(User.firebase_uid == firebase_uid)
        user = session.exec(statement).first()
        if user:
            if email and user.email != email:
                user.email = email
                session.add(user)
                session.commit()
                session.refresh(user)
            return user

        user = User(email=email, firebase_uid=firebase_uid)
        session.add(user)
        session.commit()
        session.refresh(user)
        return user


def _authenticate_with_jwt(token: str) -> User:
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


def _get_default_user() -> User:
    with get_session() as session:
        user = session.get(User, 1)
        if user:
            return user

        # Create a fallback local user if the bootstrap user is missing
        fallback_user = User(email="local@example.com")
        session.add(fallback_user)
        session.commit()
        session.refresh(fallback_user)
        return fallback_user
