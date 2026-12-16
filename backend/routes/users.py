"""
User profile and settings routes.
Handles fetching user info, updating API keys (encrypted), and viewing usage statistics.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from auth import get_current_user
from database import get_db
from models import User, ApiUsage
from schemas import UserResponse, UserUpdateSettings, ApiUsageResponse
from services.crypto import encrypt_api_key

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get profile details of the authenticated user."""
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        name=current_user.name,
        avatar_url=current_user.avatar_url,
        provider=current_user.provider,
        has_api_key=bool(current_user.encrypted_api_key),
        preferred_llm=current_user.preferred_llm or "openrouter",
        preferred_model=current_user.preferred_model or "auto",
        created_at=current_user.created_at
    )


@router.put("/me/settings", response_model=UserResponse)
async def update_settings(
    settings_data: UserUpdateSettings,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update API key (AES-256 encrypted at rest) and LLM model preferences."""
    if settings_data.api_key is not None:
        if settings_data.api_key.strip() == "":
            current_user.encrypted_api_key = None
        else:
            current_user.encrypted_api_key = encrypt_api_key(settings_data.api_key.strip())

    if settings_data.preferred_llm is not None:
        current_user.preferred_llm = settings_data.preferred_llm

    if settings_data.preferred_model is not None:
        current_user.preferred_model = settings_data.preferred_model

    await db.commit()
    await db.refresh(current_user)

    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        name=current_user.name,
        avatar_url=current_user.avatar_url,
        provider=current_user.provider,
        has_api_key=bool(current_user.encrypted_api_key),
        preferred_llm=current_user.preferred_llm,
        preferred_model=current_user.preferred_model,
        created_at=current_user.created_at
    )


@router.get("/me/usage", response_model=List[ApiUsageResponse])
async def get_usage(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Fetch usage history for the authenticated user."""
    result = await db.execute(
        select(ApiUsage)
        .where(ApiUsage.user_id == current_user.id)
        .order_by(ApiUsage.created_at.desc())
        .limit(50)
    )
    return result.scalars().all()
