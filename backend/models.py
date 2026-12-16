"""
SQLAlchemy models — 4 tables, no premature normalization.
JSONB columns for flexible analysis results.
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Integer, Numeric, ForeignKey, DateTime, BigInteger, JSON, Uuid
from sqlalchemy.orm import relationship
from database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255))
    avatar_url = Column(Text)
    provider = Column(String(50), default="google")
    encrypted_api_key = Column(Text)  # AES-256-GCM encrypted
    preferred_llm = Column(String(50), default="openrouter")
    preferred_model = Column(String(100), default="auto")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    reports = relationship("Report", back_populates="user", cascade="all, delete-orphan")
    usage_records = relationship("ApiUsage", back_populates="user", cascade="all, delete-orphan")


class Report(Base):
    __tablename__ = "reports"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    startup_idea = Column(Text, nullable=False)
    status = Column(String(20), default="pending", index=True)  # pending, processing, completed, failed

    # Structured results — JSONB keeps schema flexible, zero migrations for structure changes
    market_analysis = Column(JSON)
    customer_analysis = Column(JSON)
    competitor_analysis = Column(JSON)
    business_analysis = Column(JSON)
    technical_analysis = Column(JSON)
    risk_analysis = Column(JSON)

    # Final verdict
    feasibility_score = Column(Numeric(3, 1))  # 0.0 to 10.0
    recommendation = Column(String(20))  # proceed, improve, not_viable
    key_findings = Column(JSON)
    supporting_evidence = Column(JSON)

    # Metadata
    llm_provider = Column(String(50))
    llm_model = Column(String(100))
    tokens_used = Column(Integer)
    processing_time_ms = Column(Integer)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    completed_at = Column(DateTime(timezone=True))

    user = relationship("User", back_populates="reports")


class ApiUsage(Base):
    __tablename__ = "api_usage"

    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    endpoint = Column(String(100))
    tokens_in = Column(Integer, default=0)
    tokens_out = Column(Integer, default=0)
    cost_usd = Column(Numeric(10, 6), default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="usage_records")


class KnowledgeSource(Base):
    __tablename__ = "knowledge_sources"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_type = Column(String(50))  # market_data, research, news, competitor
    title = Column(Text)
    url = Column(Text)
    content_hash = Column(String(64))  # SHA-256 for dedup
    chunk_count = Column(Integer)
    created_at = Column(DateTime(timezone=True), default=utcnow)
