"""
Pydantic schemas for request validation and response serialization.
Strict type validation on all incoming and outgoing data.
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Any, Dict, List
from datetime import datetime
from uuid import UUID


# --- User Schemas ---

class UserBase(BaseModel):
    email: EmailStr
    name: Optional[str] = None
    avatar_url: Optional[str] = None

class UserCreate(UserBase):
    provider: str = "google"

class UserUpdateSettings(BaseModel):
    api_key: Optional[str] = Field(None, description="Plaintext API key to be encrypted")
    preferred_llm: Optional[str] = Field("openrouter", description="openrouter, anthropic, openai, gemini, groq")
    preferred_model: Optional[str] = Field("auto", description="Model identifier e.g. anthropic/claude-3.5-sonnet")

class UserResponse(UserBase):
    id: UUID
    provider: str
    has_api_key: bool = False
    preferred_llm: str
    preferred_model: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- API Usage Schemas ---

class ApiUsageResponse(BaseModel):
    endpoint: str
    tokens_in: int
    tokens_out: int
    cost_usd: float
    created_at: datetime

    class Config:
        from_attributes = True


class KnowledgeSourceResponse(BaseModel):
    id: UUID
    source_type: Optional[str] = None
    title: Optional[str] = None
    url: Optional[str] = None
    content_hash: Optional[str] = None
    chunk_count: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Analysis & Report Schemas ---

class AnalyzeRequest(BaseModel):
    startup_idea: str = Field(..., min_length=10, max_length=5000, description="Detailed description of the startup idea")
    target_market: Optional[str] = Field(None, max_length=500, description="Optional target market/geography")
    industry: Optional[str] = Field(None, max_length=120, description="Optional industry or sector")
    stage: Optional[str] = Field(None, max_length=80, description="Optional startup stage")
    business_model: Optional[str] = Field(None, max_length=120, description="Optional revenue/business model")
    analysis_depth: Optional[str] = Field("standard", description="standard or deep")
    focus_lenses: Optional[List[str]] = Field(None, description="Optional focus dimensions")
    custom_llm_provider: Optional[str] = None
    custom_llm_model: Optional[str] = None

class ReportSummaryResponse(BaseModel):
    id: UUID
    startup_idea: str
    status: str
    feasibility_score: Optional[float] = None
    recommendation: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ReportDetailResponse(ReportSummaryResponse):
    market_analysis: Optional[Dict[str, Any]] = None
    customer_analysis: Optional[Dict[str, Any]] = None
    competitor_analysis: Optional[Dict[str, Any]] = None
    business_analysis: Optional[Dict[str, Any]] = None
    technical_analysis: Optional[Dict[str, Any]] = None
    risk_analysis: Optional[Dict[str, Any]] = None
    key_findings: Optional[List[str]] = None
    supporting_evidence: Optional[Dict[str, Any]] = None
    llm_provider: Optional[str] = None
    llm_model: Optional[str] = None
    tokens_used: Optional[int] = None
    processing_time_ms: Optional[int] = None


# --- Token / Auth Schemas ---

class TokenPayload(BaseModel):
    sub: str  # User ID or Email
    email: Optional[str] = None
    exp: Optional[int] = None
