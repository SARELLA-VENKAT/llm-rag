"""
Feasibility Analysis Router.
Initiates background startup analysis and provides SSE stream for real-time progress.
"""

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from uuid import UUID
import uuid
import json
import asyncio

from auth import get_current_user
from database import get_db, async_session
from models import User, Report, ApiUsage, KnowledgeSource
import hashlib
from schemas import AnalyzeRequest, ReportSummaryResponse
from config import get_settings
from services.crypto import decrypt_api_key
from services.analyzer import FeasibilityAnalyzer

settings = get_settings()

router = APIRouter(prefix="/analyze", tags=["Analyze"])

# Simple in-memory progress tracker for live SSE streams
# key: report_id (str), value: asyncio.Queue of event dicts
_progress_queues = {}
_progress_history = {}


@router.post("", response_model=ReportSummaryResponse, status_code=status.HTTP_202_ACCEPTED)
async def submit_analysis(
    req: AnalyzeRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Submit a startup idea for RAG-LLM feasibility analysis.
    Creates a pending Report record and queues background analysis task.
    """
    report_id = uuid.uuid4()
    report = Report(
        id=report_id,
        user_id=current_user.id,
        startup_idea=req.startup_idea,
        status="pending",
        llm_provider=req.custom_llm_provider or current_user.preferred_llm or "openrouter",
        llm_model=req.custom_llm_model or current_user.preferred_model or "auto"
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)

    # Register progress queue & history
    queue = asyncio.Queue()
    _progress_queues[str(report_id)] = queue
    _progress_history[str(report_id)] = []

    background_tasks.add_task(
        run_analysis_pipeline,
        str(report_id),
        req.startup_idea,
        current_user.id,
        req.target_market,
        current_user.encrypted_api_key,
        report.llm_provider,
        report.llm_model,
        req.industry,
        req.stage,
        req.business_model,
        req.analysis_depth,
        req.focus_lenses,
    )

    return report


async def run_analysis_pipeline(
    report_id: str,
    startup_idea: str,
    user_id: UUID,
    target_market: str = None,
    encrypted_api_key: str = None,
    provider: str = "openrouter",
    model: str = "auto",
    industry: str = None,
    stage: str = None,
    business_model: str = None,
    analysis_depth: str = "standard",
    focus_lenses: list = None,
):
    """Run live collection, vector retrieval, OpenRouter synthesis, and persist the report."""
    queue = _progress_queues.get(report_id)
    history = _progress_history.setdefault(report_id, [])

    async def emit(step: str, progress: int, message: str, data: dict = None):
        event = {"step": step, "progress": progress, "message": message, "data": data or {}}
        history.append(event)
        if queue:
            await queue.put(event)

    started = __import__("time").perf_counter()
    try:
        async with async_session() as session:
            db_res = await session.execute(select(Report).where(Report.id == UUID(report_id)))
            rep = db_res.scalars().first()
            if rep:
                rep.status = "processing"
                await session.commit()

        await emit("initialized", 10, "Parsed startup concept & target parameters")
        await emit("collecting_data", 28, "Collecting live market, competitor & pricing intelligence...")

        api_key = ""
        if encrypted_api_key:
            try:
                api_key = decrypt_api_key(encrypted_api_key)
            except Exception:
                api_key = ""
        api_key = api_key or settings.openrouter_api_key
        if not api_key:
            raise RuntimeError("OpenRouter API key is missing. Add it in Settings.")

        await emit("embedding_chunks", 48, "Chunking and indexing RAG knowledge base...")
        await emit("rag_retrieval", 68, "Retrieving semantic evidence across 6 feasibility lenses...")
        analyzer = FeasibilityAnalyzer(api_key=api_key, provider=provider, model=model)

        await emit("llm_reasoning", 85, f"Synthesizing feasibility report ({provider} / {model})...")
        result = await analyzer.analyze(
            report_id,
            startup_idea,
            target_market,
            industry=industry,
            stage=stage,
            business_model=business_model,
            analysis_depth=analysis_depth,
            focus_lenses=focus_lenses,
        )

        meta = result.pop("_meta", {})
        tokens_used = meta.get("tokens_used")
        used_model = meta.get("model") or model
        elapsed_ms = int((__import__("time").perf_counter() - started) * 1000)

        async with async_session() as session:
            db_result = await session.execute(select(Report).where(Report.id == UUID(report_id)))
            rep = db_result.scalars().first()
            if rep:
                rep.status = "completed"
                rep.completed_at = __import__("datetime").datetime.now(__import__("datetime").timezone.utc)
                rep.feasibility_score = result["feasibility_score"]
                rep.recommendation = result["recommendation"]
                rep.market_analysis = result["market_analysis"]
                rep.customer_analysis = result["customer_analysis"]
                rep.competitor_analysis = result["competitor_analysis"]
                rep.business_analysis = result["business_analysis"]
                rep.technical_analysis = result["technical_analysis"]
                rep.risk_analysis = result["risk_analysis"]
                rep.key_findings = result["key_findings"]
                rep.supporting_evidence = result.get("supporting_evidence", {})
                rep.tokens_used = tokens_used
                rep.llm_model = used_model
                rep.processing_time_ms = elapsed_ms
                session.add(
                    ApiUsage(
                        user_id=user_id,
                        endpoint="/api/v1/analyze",
                        tokens_in=meta.get("prompt_tokens") or 0,
                        tokens_out=meta.get("completion_tokens") or 0,
                        cost_usd=0,
                    )
                )
                for chunk in meta.get("collected_chunks") or []:
                    content_str = f"{chunk.get('title', '')}|{chunk.get('url', '')}|{chunk.get('content', '')}"
                    chash = hashlib.sha256(content_str.encode("utf-8")).hexdigest()
                    existing_ks = await session.execute(
                        select(KnowledgeSource).where(KnowledgeSource.content_hash == chash)
                    )
                    if not existing_ks.scalars().first():
                        words_cnt = len((chunk.get("content") or "").split())
                        chunk_cnt = max(1, (words_cnt // 450) + 1)
                        session.add(
                            KnowledgeSource(
                                source_type=chunk.get("source_type", "general")[:50],
                                title=(chunk.get("title") or "Untitled source")[:500],
                                url=chunk.get("url") or "",
                                content_hash=chash,
                                chunk_count=chunk_cnt,
                            )
                        )
                await session.commit()

        await emit("completed", 100, "Feasibility analysis complete", {"report_id": report_id})

    except Exception as e:
        import logging
        logging.getLogger(__name__).exception("Analysis pipeline failed for %s: %s", report_id, e)
        await emit("failed", 0, f"Analysis failed: {str(e)}")
        async with async_session() as session:
            result = await session.execute(select(Report).where(Report.id == UUID(report_id)))
            rep = result.scalars().first()
            if rep:
                rep.status = "failed"
                await session.commit()
    finally:
        if queue:
            await queue.put(None)  # Signal end of stream


@router.get("/stream/{report_id}")
async def stream_progress(report_id: str, current_user: User = Depends(get_current_user)):
    """
    Server-Sent Events (SSE) endpoint to stream live analysis progress to frontend.
    """
    queue = _progress_queues.get(report_id)
    history = _progress_history.get(report_id, [])

    async def event_generator():
        if not queue and not history:
            yield f"data: {json.dumps({'step': 'error', 'message': 'Invalid or expired stream session'})}\n\n"
            return

        sent_count = 0
        for ev in list(history):
            yield f"data: {json.dumps(ev)}\n\n"
            sent_count += 1
            if ev.get("step") in ("completed", "failed"):
                yield f"data: {json.dumps({'step': 'done'})}\n\n"
                return

        if not queue:
            yield f"data: {json.dumps({'step': 'done'})}\n\n"
            return

        while True:
            item = await queue.get()
            if item is None:
                yield f"data: {json.dumps({'step': 'done'})}\n\n"
                break
            if len(history) > sent_count:
                sent_count += 1
            yield f"data: {json.dumps(item)}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
