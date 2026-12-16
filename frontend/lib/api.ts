/**
 * Centralized Backend API Client.
 * Automatically attaches Authorization JWT headers, parses structured errors,
 * and supports SSE progress streaming.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  provider: string;
  has_api_key: boolean;
  preferred_llm: string;
  preferred_model: string;
  created_at: string;
}

export interface ApiUsageItem {
  endpoint: string;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number;
  created_at: string;
}

export interface ReportSummary {
  id: string;
  startup_idea: string;
  status: "pending" | "processing" | "completed" | "failed";
  feasibility_score: number | null;
  recommendation: "proceed" | "improve" | "not_viable" | null;
  created_at: string;
  completed_at: string | null;
}

export interface EvidenceSource {
  title?: string;
  url?: string;
  source_type?: string;
  claim?: string;
  dimension?: string;
}

export interface KnowledgeSourceItem {
  id: string;
  source_type: string | null;
  title: string | null;
  url: string | null;
  content_hash: string | null;
  chunk_count: number | null;
  created_at: string;
}

export interface MarketAnalysis {
  tam?: string;
  sam?: string;
  som?: string;
  cagr?: string;
  summary?: string;
  sources?: EvidenceSource[];
}

export interface CustomerAnalysis {
  primary_persona?: string;
  pain_points?: string[];
  willingness_to_pay?: string;
  sources?: EvidenceSource[];
}

export interface CompetitorAnalysis {
  direct_competitors?: string[];
  indirect_competitors?: string[];
  moat?: string;
  sources?: EvidenceSource[];
}

export interface BusinessAnalysis {
  revenue_model?: string;
  expected_cac?: string;
  expected_ltv?: string;
  ltv_cac_ratio?: string;
  sources?: EvidenceSource[];
}

export interface TechnicalAnalysis {
  complexity?: string;
  stack_requirements?: string[];
  scalability?: string;
  sources?: EvidenceSource[];
}

export interface RiskAnalysis {
  regulatory_risk?: string;
  operational_risk?: string;
  mitigation_strategy?: string;
  sources?: EvidenceSource[];
}

export interface ReportDetail extends ReportSummary {
  market_analysis?: MarketAnalysis;
  customer_analysis?: CustomerAnalysis;
  competitor_analysis?: CompetitorAnalysis;
  business_analysis?: BusinessAnalysis;
  technical_analysis?: TechnicalAnalysis;
  risk_analysis?: RiskAnalysis;
  key_findings?: string[];
  supporting_evidence?: {
    sources?: EvidenceSource[];
    dimension_sources?: Record<string, EvidenceSource[]>;
  };
  llm_provider?: string;
  llm_model?: string;
  tokens_used?: number;
  processing_time_ms?: number;
}

export interface SubmitAnalysisPayload {
  startupIdea: string;
  targetMarket?: string;
  industry?: string;
  stage?: string;
  businessModel?: string;
  analysisDepth?: string;
  focusLenses?: string[];
  customProvider?: string;
  customModel?: string;
}

export interface StreamProgressEvent {
  step: string;
  progress?: number;
  message?: string;
  data?: Record<string, unknown>;
}

interface ValidationErrorItem {
  loc?: (string | number)[];
  msg?: string;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as {
      detail?: string | ValidationErrorItem[];
      message?: string;
    };
    if (typeof body?.detail === "string") return body.detail;
    if (Array.isArray(body?.detail)) {
      return body.detail
        .map((err) => {
          const loc = Array.isArray(err.loc) ? err.loc[err.loc.length - 1] : "field";
          return `${loc}: ${err.msg ?? "invalid"}`;
        })
        .join("; ");
    }
    if (typeof body?.message === "string") return body.message;
  } catch {
    // ignore non-JSON body
  }
  return `${fallback} (HTTP ${res.status})`;
}

class ApiClient {
  private getHeaders(token?: string): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  async getMe(token: string): Promise<UserProfile> {
    const res = await fetch(`${API_BASE}/users/me`, {
      headers: this.getHeaders(token),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch user profile"));
    return res.json();
  }

  async updateSettings(
    token: string,
    data: { api_key?: string; preferred_llm?: string; preferred_model?: string }
  ): Promise<UserProfile> {
    const res = await fetch(`${API_BASE}/users/me/settings`, {
      method: "PUT",
      headers: this.getHeaders(token),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to update settings"));
    return res.json();
  }

  async getUsage(token: string): Promise<ApiUsageItem[]> {
    const res = await fetch(`${API_BASE}/users/me/usage`, {
      headers: this.getHeaders(token),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch usage history"));
    return res.json();
  }

  async listReports(token: string): Promise<ReportSummary[]> {
    const res = await fetch(`${API_BASE}/reports`, {
      headers: this.getHeaders(token),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch reports"));
    return res.json();
  }

  async listKnowledgeSources(token: string): Promise<KnowledgeSourceItem[]> {
    const res = await fetch(`${API_BASE}/reports/knowledge-sources`, {
      headers: this.getHeaders(token),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch knowledge sources"));
    return res.json();
  }

  async getReport(token: string, id: string): Promise<ReportDetail> {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      headers: this.getHeaders(token),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to fetch report detail"));
    return res.json();
  }

  async deleteReport(token: string, id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      method: "DELETE",
      headers: this.getHeaders(token),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to delete report"));
  }

  async submitAnalysis(token: string, payload: SubmitAnalysisPayload): Promise<ReportSummary> {
    const res = await fetch(`${API_BASE}/analyze`, {
      method: "POST",
      headers: this.getHeaders(token),
      body: JSON.stringify({
        startup_idea: payload.startupIdea,
        target_market: payload.targetMarket || undefined,
        industry: payload.industry || undefined,
        stage: payload.stage || undefined,
        business_model: payload.businessModel || undefined,
        analysis_depth: payload.analysisDepth || "standard",
        focus_lenses:
          payload.focusLenses && payload.focusLenses.length > 0
            ? payload.focusLenses
            : undefined,
        custom_llm_provider: payload.customProvider || undefined,
        custom_llm_model: payload.customModel || undefined,
      }),
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to submit analysis"));
    return res.json();
  }

  async streamAnalysisProgress(
    token: string,
    reportId: string,
    onEvent: (event: StreamProgressEvent) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const res = await fetch(`${API_BASE}/analyze/stream/${reportId}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    if (!res.ok || !res.body) {
      throw new Error("Progress stream unavailable");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() || "";
      for (const block of lines) {
        const dataLine = block.split("\n").find((l) => l.startsWith("data:"));
        if (!dataLine) continue;
        try {
          const parsed = JSON.parse(dataLine.slice(5).trim()) as StreamProgressEvent;
          onEvent(parsed);
        } catch {
          // ignore malformed event chunk
        }
      }
    }
  }
}

export const api = new ApiClient();
