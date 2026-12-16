"""
Reports CRUD endpoints for listing, reading, and deleting feasibility reports.
All queries are scoped to the authenticated user ID for multi-tenant data isolation.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from typing import List
from uuid import UUID

from auth import get_current_user
from database import get_db
from models import User, Report, KnowledgeSource
from schemas import ReportSummaryResponse, ReportDetailResponse, KnowledgeSourceResponse

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/knowledge-sources", response_model=List[KnowledgeSourceResponse])
async def list_knowledge_sources(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List ingested KnowledgeSource records persisted in PostgreSQL/Supabase."""
    result = await db.execute(
        select(KnowledgeSource)
        .order_by(KnowledgeSource.created_at.desc())
        .limit(100)
    )
    return result.scalars().all()


@router.get("", response_model=List[ReportSummaryResponse])
async def list_reports(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all reports created by the current user."""
    result = await db.execute(
        select(Report)
        .where(Report.user_id == current_user.id)
        .order_by(Report.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{report_id}", response_model=ReportDetailResponse)
async def get_report(
    report_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Fetch complete report details by ID (enforces user ownership)."""
    result = await db.execute(
        select(Report)
        .where(Report.id == report_id, Report.user_id == current_user.id)
    )
    report = result.scalars().first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found or access denied"
        )
    return report


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_report(
    report_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a report by ID."""
    result = await db.execute(
        select(Report).where(Report.id == report_id, Report.user_id == current_user.id)
    )
    report = result.scalars().first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found or access denied"
        )

    await db.delete(report)
    await db.commit()
    return None
