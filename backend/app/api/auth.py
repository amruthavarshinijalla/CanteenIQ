from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, require_roles
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models.user import User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse, status_code=201)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == data.email)):
        raise HTTPException(status_code=409, detail="Email is already registered")
    # Public registration can create students and NGO requests, never staff accounts.
    if data.role == UserRole.staff:
        raise HTTPException(status_code=403, detail="Staff accounts must be provisioned by an administrator")
    user = User(name=data.name, email=data.email, password_hash=hash_password(data.password),
                role=data.role, is_approved=(data.role != UserRole.ngo))
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(str(user.id))
    return {"access_token": token, "user": user}

@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email))
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    if user.role == UserRole.ngo and not user.is_approved:
        raise HTTPException(status_code=403, detail="NGO account is awaiting staff approval")
    return {"access_token": create_access_token(str(user.id)), "user": user}

@router.get("/me", response_model=UserResponse)
def me(user: User = Depends(get_current_user)):
    return user

@router.get("/ngo/pending", response_model=list[UserResponse])
def pending_ngos(db: Session = Depends(get_db), _: User = Depends(require_roles(UserRole.staff))):
    return list(db.scalars(select(User).where(User.role == UserRole.ngo, User.is_approved.is_(False))).all())

@router.post("/ngo/{user_id}/approve", response_model=UserResponse)
def approve_ngo(user_id: int, db: Session = Depends(get_db), _: User = Depends(require_roles(UserRole.staff))):
    user = db.get(User, user_id)
    if not user or user.role != UserRole.ngo:
        raise HTTPException(status_code=404, detail="NGO account not found")
    user.is_approved = True
    db.commit()
    db.refresh(user)
    return user
