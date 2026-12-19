
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.models.user import User, UserRole


bearer_scheme = HTTPBearer()


def get_user_from_token(token: str, db: Session) -> User:
    error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"}
    )

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm]
        )

        user_id = int(payload.get("sub", ""))

    except (JWTError, ValueError, TypeError):
        raise error

    user = db.get(User, user_id)

    if not user:
        raise error

    if user.role == UserRole.ngo and not user.is_approved:
        raise HTTPException(
            status_code=403,
            detail="NGO account is awaiting staff approval"
        )

    return user


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
) -> User:

    return get_user_from_token(credentials.credentials, db)


def require_roles(*roles: UserRole):
    def checker(user: User = Depends(get_current_user)) -> User:

        if user.role not in roles:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to perform this action"
            )

        return user

    return checker
