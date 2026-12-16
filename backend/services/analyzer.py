"""
Feasibility Analyzer Engine.
Orchestrates RAG retrieval + LLM prompt evaluation across all 6 core analysis dimensions:
1. Market Analysis
2. Customer Analysis
3. Competitor Analysis
4. Business & Financial Analysis
5. Technical Analysis
6. Risk & Mitigation Analysis
"""

import asyncio
from typing import Dict, Any
from services.collector import InformationCollector
from services.processor import DataProcessor
from services.rag import RAGEngine
from services.llm import MultiLLMClient


class FeasibilityAnalyzer:
    def __init__(self, api_key: str = None, provider: str = "openrouter", model: str = "auto"):
        self.collector = InformationCollector()
        self.processor = DataProcessor()
        self.rag = RAGEngine()
        self.llm = MultiLLMClient(api_key=api_key, provider=provider)
        self.model = model

    async def analyze(
        self,
        report_id: str,
        startup_idea: str,
        target_market: str = None,
        industry: str = None,
        stage: str = None,
        business_model: str = None,
        analysis_depth: str = "standard",
        focus_lenses: list = None,
    ) -> Dict[str, Any]:
        """Runs end-to-end RAG collection and 6-dimension LLM synthesis."""
        # 1. Collect Live Data
        raw_chunks = await self.collector.collect_market_intelligence(
            startup_idea, target_market, industry
        )

        # 2. Index in ChromaDB & retrieve per-dimension RAG chunks (non-blocking with timeout fallback)
        rag_chunks = []
        dimension_queries = {
            "market": f"{startup_idea} {target_market or ''} market size demand growth CAGR",
            "customer": f"{startup_idea} {target_market or ''} target customer pain points pricing",
            "competitor": f"{startup_idea} {target_market or ''} competitors alternatives moat",
            "business": f"{startup_idea} {business_model or ''} revenue CAC LTV unit economics",
            "technical": f"{startup_idea} {industry or ''} technical architecture operational stack",
            "risk": f"{startup_idea} {target_market or ''} regulatory operational risks challenges",
        }
        try:
            embedded_count = await asyncio.wait_for(
                self.processor.process_and_embed(report_id, raw_chunks),
                timeout=8.0,
            )
            if embedded_count > 0:
                rag_chunks = await asyncio.wait_for(
                    self.rag.retrieve_context(
                        report_id,
                        f"{startup_idea} {target_market or ''} {industry or ''} market competitors risks",
                        top_k=8 if analysis_depth == "deep" else 5,
                    ),
                    timeout=5.0,
                )
        except Exception:
            rag_chunks = []

        # Map collected sources to each of the 6 dimensions so every dimension shows its evidence sources
        def _src_item(item: Dict[str, Any], dim: str) -> Dict[str, str]:
            return {
                "title": item.get("title", "Research source"),
                "url": item.get("url", ""),
                "source_type": item.get("source_type", "general"),
                "claim": (item.get("content", "") or "")[:320],
                "dimension": dim,
            }

        dimension_sources: Dict[str, list] = {}
        for dim_key in dimension_queries:
            matched = [
                _src_item(item, dim_key)
                for item in raw_chunks
                if item.get("target_dimension") == dim_key
            ]
            if not matched:
                for item in raw_chunks:
                    stype = (item.get("source_type") or "").lower()
                    text_low = f"{item.get('title', '')} {item.get('content', '')}".lower()
                    if dim_key == "market" and any(k in text_low for k in ("market", "growth", "demand", "gdp", "industry")):
                        matched.append(_src_item(item, dim_key))
                    elif dim_key == "customer" and any(k in text_low for k in ("consumer", "customer", "feedback", "thread", "demand", "buyer")):
                        matched.append(_src_item(item, dim_key))
                    elif dim_key == "competitor" and ("osm" in stype or "serper" in stype or any(k in text_low for k in ("competitor", "cafe", "chain", "brand", "mapped"))):
                        matched.append(_src_item(item, dim_key))
                    elif dim_key == "business" and any(k in text_low for k in ("revenue", "margin", "pricing", "cost", "profit")):
                        matched.append(_src_item(item, dim_key))
                    elif dim_key == "technical" and ("github" in stype or "wiki" in stype or any(k in text_low for k in ("stack", "pos", "software", "equipment", "architecture"))):
                        matched.append(_src_item(item, dim_key))
                    elif dim_key == "risk" and any(k in text_low for k in ("risk", "fssai", "safety", "license", "regulation", "compliance")):
                        matched.append(_src_item(item, dim_key))
            if not matched:
                matched = [_src_item(item, dim_key) for item in raw_chunks[:2]]
            dimension_sources[dim_key] = matched[:3]

        context_chunks = [
            f"[{item.get('source_type', 'source')}] {item.get('title', 'Source')} ({item.get('url', '')}): {item.get('content', '')}"
            for item in raw_chunks
        ]
        if rag_chunks:
            context_chunks = rag_chunks + context_chunks
        context = "\n\n".join(context_chunks)

        lenses_text = ", ".join(focus_lenses) if focus_lenses else "All 6 dimensions"
        prompt = f'''Analyze this startup idea and return compact, strictly valid JSON (keep each string concise, 1-2 sentences).
Startup idea: {startup_idea}
Target market: {target_market or "Not specified"}
Industry / sector: {industry or "Not specified"}
Startup stage: {stage or "Idea / Pre-seed"}
Business model: {business_model or "Not specified"}
Analysis depth: {analysis_depth or "standard"}
Priority lenses: {lenses_text}
RAG evidence:
{context[:6000]}

Return this JSON shape:
{{
  "feasibility_score": number from 0 to 10,
  "recommendation": "proceed" | "improve" | "not_viable",
  "market_analysis": {{"tam":"...","sam":"...","som":"...","cagr":"...","summary":"..."}},
  "customer_analysis": {{"primary_persona":"...","pain_points":["..."],"willingness_to_pay":"..."}},
  "competitor_analysis": {{"direct_competitors":["..."],"indirect_competitors":["..."],"moat":"..."}},
  "business_analysis": {{"revenue_model":"...","expected_cac":"...","expected_ltv":"...","ltv_cac_ratio":"..."}},
  "technical_analysis": {{"complexity":"...","stack_requirements":["..."],"scalability":"..."}},
  "risk_analysis": {{"regulatory_risk":"...","operational_risk":"...","mitigation_strategy":"..."}},
  "key_findings":["...","...","..."],
  "supporting_evidence": {{"sources": [{{"title":"...","url":"...","claim":"...","dimension":"market|customer|competitor|business|technical|risk"}}]}}
}}
Clearly distinguish evidence-backed claims from estimates. Cite real URLs from the RAG evidence when available.'''

        try:
            result = await self.llm.generate_json(
                prompt,
                "You are a rigorous startup feasibility analyst.",
                self.model,
            )
        except Exception as err:
            evidence_sources = [
                {
                    "title": item.get("title", "Research source"),
                    "url": item.get("url", ""),
                    "claim": item.get("content", "")[:500],
                }
                for item in raw_chunks
            ]
            market_label = target_market or "target customer segment"
            industry_label = industry or "target sector"
            model_label = business_model or "Recurring / Pilot revenue model"
            result = {
                "feasibility_score": 6.0,
                "recommendation": "improve",
                "market_analysis": {
                    "tam": f"Requires primary sizing for {industry_label}",
                    "sam": f"Serviceable segment in {market_label}",
                    "som": "Initial 12-month pilot cohort of early adopters",
                    "cagr": "Pending live LLM/analyst benchmark",
                    "summary": f"Preliminary evidence collected for '{startup_idea[:120]}'. Live LLM synthesis encountered an upstream error ({str(err)[:120]}), so market figures remain estimates pending validation.",
                },
                "customer_analysis": {
                    "primary_persona": f"Early-stage buyers in {market_label} experiencing the core workflow bottleneck",
                    "pain_points": [
                        "High friction or manual effort in current workflows",
                        "Fragmented existing tools or inconsistent alternatives",
                        "Need for measurable ROI before switching",
                    ],
                    "willingness_to_pay": "Validate with 5-10 customer discovery calls and a paid pilot offer",
                },
                "competitor_analysis": {
                    "direct_competitors": ["Existing category specialists", "Regional/vertical incumbents"],
                    "indirect_competitors": ["Spreadsheets / manual workflows", "General-purpose software"],
                    "moat": "Focus on workflow speed, domain-specific accuracy, and tight distribution partnerships.",
                },
                "business_analysis": {
                    "revenue_model": model_label,
                    "expected_cac": "Estimate via initial outbound & partner channel tests",
                    "expected_ltv": "Depends on retention and expansion after 90-day pilot",
                    "ltv_cac_ratio": "Target > 3.0x once pilot conversion is measured",
                },
                "technical_analysis": {
                    "complexity": "Moderate",
                    "stack_requirements": [
                        "Core web/API application",
                        "Data & analytics pipeline",
                        "Billing & authentication",
                        "Automated monitoring",
                    ],
                    "scalability": "Build a lean MVP around one core workflow before scaling infrastructure.",
                },
                "risk_analysis": {
                    "regulatory_risk": f"Verify privacy, licensing, and compliance obligations in {market_label}.",
                    "operational_risk": "Customer acquisition cost and onboarding friction in early cohorts.",
                    "mitigation_strategy": "Run a 30-day structured pilot with clear success metrics before committing full build capital.",
                },
                "key_findings": [
                    f"Collected {len(evidence_sources)} research snippets for '{startup_idea[:80]}'",
                    f"Primary focus area: {market_label} ({stage or 'Early stage'})",
                    "Validate willingness to pay and competitive differentiation with early pilot users",
                ],
                "supporting_evidence": {"sources": evidence_sources},
                "_fallback_used": True,
            }

        usage = result.pop("_usage", None) or {}
        used_model = result.pop("_model", None) or self.model
        result.pop("_fallback_used", None)

        score = float(result.get("feasibility_score", 5.0))
        result["feasibility_score"] = max(0.0, min(10.0, score))
        if result.get("recommendation") not in {"proceed", "improve", "not_viable"}:
            result["recommendation"] = (
                "proceed" if score >= 7.5 else "improve" if score >= 5 else "not_viable"
            )
        result.setdefault("supporting_evidence", {"sources": []})
        # Merge collected raw chunks + dimension_sources so all retrieved sources & 6-dimension mappings are preserved
        existing_sources = result["supporting_evidence"].get("sources") or []
        seen_titles = {s.get("title") for s in existing_sources if isinstance(s, dict)}
        for item in raw_chunks:
            title = item.get("title", "Research source")
            if title not in seen_titles:
                seen_titles.add(title)
                existing_sources.append({
                    "title": title,
                    "url": item.get("url", ""),
                    "source_type": item.get("source_type", "general"),
                    "claim": (item.get("content", "") or "")[:320],
                    "dimension": item.get("target_dimension", "general"),
                })
        result["supporting_evidence"]["sources"] = existing_sources
        result["supporting_evidence"]["dimension_sources"] = dimension_sources

        # Attach per-dimension sources onto each dimension object as well
        dim_field_map = {
            "market": "market_analysis",
            "customer": "customer_analysis",
            "competitor": "competitor_analysis",
            "business": "business_analysis",
            "technical": "technical_analysis",
            "risk": "risk_analysis",
        }
        for dim_key, field_name in dim_field_map.items():
            if isinstance(result.get(field_name), dict):
                result[field_name].setdefault("sources", dimension_sources.get(dim_key, []))

        result["_meta"] = {
            "tokens_used": usage.get("total_tokens"),
            "prompt_tokens": usage.get("prompt_tokens", 0),
            "completion_tokens": usage.get("completion_tokens", 0),
            "model": used_model,
            "collected_chunks": raw_chunks,
        }
        return result
