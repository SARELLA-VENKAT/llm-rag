"""
Fortress JWT Authentication & Verification for FastAPI endpoints.
Validates incoming JWT bearer tokens against JWT_SECRET.
Ensures zero unauthenticated access to backend APIs.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from config import get_settings
from database import get_db
from models import User
import uuid

settings = get_settings()
security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Validates JWT token from Authorization Bearer header.
    Decodes token, extracts email/user_id, fetches or auto-creates User in DB.
    Raises 401 Unauthorized if token is missing or invalid.
    """
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials missing",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
            options={"verify_sub": False, "verify_aud": False}
        )
        
        email: str = payload.get("email") or payload.get("sub")
        if not email:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload: missing email or sub",
            )
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token validation failed: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Fetch user from PostgreSQL
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalars().first()

    # Auto-provision user record if first-time authenticated request
    if not user:
        name = payload.get("name", email.split("@")[0])
        avatar_url = payload.get("picture") or payload.get("avatar_url")
        user = User(
            id=uuid.uuid4(),
            email=email,
            name=name,
            avatar_url=avatar_url,
            provider=payload.get("provider", "google")
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    return user
