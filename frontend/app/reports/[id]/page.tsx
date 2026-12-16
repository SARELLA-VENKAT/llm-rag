"use client";

import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { use, Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { api, EvidenceSource, ReportDetail } from "@/lib/api";
import styles from "@/app/app-shell.module.css";

function DimensionSources({ sources }: { sources?: EvidenceSource[] }) {
  if (!sources || sources.length === 0) return null;
  return (
    <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(36, 35, 31, 0.12)" }}>
      <span style={{ display: "block", fontSize: 9, fontFamily: '"Geist Mono", monospace', letterSpacing: "0.06em", color: "#5e594f", marginBottom: 6 }}>
        DATA SOURCES ({sources.length})
      </span>
      <div style={{ display: "grid", gap: 4 }}>
        {sources.map((src, i) => (
          <div key={i} style={{ fontSize: 11, lineHeight: 1.35 }}>
            {src.url ? (
              <a
                href={src.url}
                target="_blank"
                rel="noreferrer"
                style={{ color: "#8a3e31", textDecoration: "underline", fontWeight: 600 }}
              >
                {src.title || "Source"} ↗
              </a>
            ) : (
              <span style={{ color: "#5e594f", fontWeight: 600 }}>{src.title || "Source"}</span>
            )}
            {src.source_type && (
              <span style={{ marginLeft: 6, fontSize: 9, fontFamily: '"Geist Mono", monospace', color: "#716e67" }}>
                [{src.source_type}]
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function badgeClass(rec: string | null) {
  if (rec === "proceed") return `${styles.badge} ${styles.badgeProceed}`;
  if (rec === "improve") return `${styles.badge} ${styles.badgeImprove}`;
  if (rec === "not_viable") return `${styles.badge} ${styles.badgeNotViable}`;
  return `${styles.badge} ${styles.badgeNeutral}`;
}

function buildMarkdownReport(r: ReportDetail): string {
  const m = r.market_analysis || {};
  const c = r.customer_analysis || {};
  const comp = r.competitor_analysis || {};
  const b = r.business_analysis || {};
  const t = r.technical_analysis || {};
  const risk = r.risk_analysis || {};
  const sources = r.supporting_evidence?.sources || [];

  return [
    `# Startup Feasibility Report`,
    `**Idea:** ${r.startup_idea}`,
    `**Verdict:** ${r.recommendation || r.status} | **Score:** ${r.feasibility_score ?? "N/A"} / 10`,
    `**Model:** ${r.llm_provider || "openrouter"} (${r.llm_model || "auto"}) | **Generated:** ${r.created_at}`,
    ``,
    `## Key Executive Findings`,
    ...(r.key_findings || []).map((f) => `- ${f}`),
    ``,
    `## 1. Market Size & Growth`,
    `- **TAM:** ${m.tam || "N/A"}`,
    `- **SAM:** ${m.sam || "N/A"}`,
    `- **SOM:** ${m.som || "N/A"}`,
    `- **CAGR:** ${m.cagr || "N/A"}`,
    `- **Summary:** ${m.summary || "N/A"}`,
    ``,
    `## 2. Customer Persona & Pain Points`,
    `- **Primary Persona:** ${c.primary_persona || "N/A"}`,
    `- **Willingness to Pay:** ${c.willingness_to_pay || "N/A"}`,
    ...(c.pain_points || []).map((p: string) => `  - ${p}`),
    ``,
    `## 3. Competitive Landscape & Moat`,
    `- **Direct Rivals:** ${(comp.direct_competitors || []).join(", ") || "N/A"}`,
    `- **Indirect Rivals:** ${(comp.indirect_competitors || []).join(", ") || "N/A"}`,
    `- **Moat:** ${comp.moat || "N/A"}`,
    ``,
    `## 4. Unit Economics & Monetization`,
    `- **Model:** ${b.revenue_model || "N/A"}`,
    `- **Est. CAC:** ${b.expected_cac || "N/A"}`,
    `- **Est. LTV:** ${b.expected_ltv || "N/A"}`,
    `- **LTV/CAC Ratio:** ${b.ltv_cac_ratio || "N/A"}`,
    ``,
    `## 5. Technical Feasibility`,
    `- **Complexity:** ${t.complexity || "N/A"}`,
    `- **Scalability:** ${t.scalability || "N/A"}`,
    `- **Stack:** ${(t.stack_requirements || []).join(", ") || "N/A"}`,
    ``,
    `## 6. Risk Assessment & Mitigations`,
    `- **Regulatory Risk:** ${risk.regulatory_risk || "N/A"}`,
    `- **Operational Risk:** ${risk.operational_risk || "N/A"}`,
    `- **Mitigation Strategy:** ${risk.mitigation_strategy || "N/A"}`,
    ``,
    `## Supporting Evidence Sources`,
    ...sources.map((s) => `- **${s.title || "Source"}** (${s.url || "no url"}): ${s.claim || ""}`),
  ].join("\n");
}

function ReportDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { data: session, status } = useSession();

  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const token = session?.accessToken;
    if (status === "loading") return;
    if (!token) {
      setLoading(false);
      setError("Authentication token unavailable.");
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const loadReport = async () => {
      try {
        const detail = await api.getReport(token, resolvedParams.id);
        if (cancelled) return;
        setReport(detail);
        setLoading(false);
        if (detail.status === "pending" || detail.status === "processing") {
          timer = setTimeout(loadReport, 1800);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load report");
          setLoading(false);
        }
      }
    };

    loadReport();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [session, status, resolvedParams.id]);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    const token = session?.accessToken;
    if (!token || !report) return;
    setDeleting(true);
    try {
      await api.deleteReport(token, report.id);
      router.push("/reports");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete report");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <main className={styles.body}>
        <div className={styles.alertInfo}>Loading feasibility report details...</div>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className={styles.body}>
        <div className={styles.alertError}>{error || "Report not found"}</div>
        <div>
          <Link href="/reports" className={styles.buttonQuiet}>
            ← Back to Reports Library
          </Link>
        </div>
      </main>
    );
  }

  const m = report.market_analysis || {};
  const c = report.customer_analysis || {};
  const comp = report.competitor_analysis || {};
  const b = report.business_analysis || {};
  const t = report.technical_analysis || {};
  const risk = report.risk_analysis || {};
  const findings = report.key_findings || [];
  const sources = report.supporting_evidence?.sources || [];
  const dimMap = report.supporting_evidence?.dimension_sources || {};

  return (
    <main className={styles.body}>
      {/* Top Action Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <Link href="/reports" className={styles.buttonQuiet} style={{ height: 38 }}>
          ← Back to Reports
        </Link>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Link
            href={`/analyze?${new URLSearchParams({ idea: report.startup_idea }).toString()}`}
            className={styles.buttonQuiet}
            style={{ height: 38 }}
          >
            Re-run &amp; Refine ↗
          </Link>
          {report.status === "completed" && (
            <>
              <button
                type="button"
                className={styles.buttonQuiet}
                style={{ height: 38 }}
                onClick={() =>
                  downloadFile(
                    buildMarkdownReport(report),
                    `feasibility-${report.id.slice(0, 8)}.md`,
                    "text/markdown"
                  )
                }
              >
                Export .MD
              </button>
              <button
                type="button"
                className={styles.buttonQuiet}
                style={{ height: 38 }}
                onClick={() =>
                  downloadFile(
                    JSON.stringify(report, null, 2),
                    `feasibility-${report.id.slice(0, 8)}.json`,
                    "application/json"
                  )
                }
              >
                Export .JSON
              </button>
              <button
                type="button"
                className={styles.buttonQuiet}
                style={{ height: 38 }}
                onClick={() => window.print()}
              >
                Print / PDF
              </button>
            </>
          )}
          <button
            type="button"
            className={styles.buttonDanger}
            style={{ height: 38 }}
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>

      {/* Verdict Hero */}
      <section className={styles.formCard} style={{ background: "#f5ebe4" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
          <div style={{ flex: 1, minWidth: 280 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              <span className={badgeClass(report.recommendation)}>
                VERDICT: {report.recommendation || report.status}
              </span>
              <span style={{ fontSize: 11, fontFamily: '"Geist Mono", monospace', color: "#716e67" }}>
                {report.llm_provider || "openrouter"} · {report.llm_model || "auto"}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 24, lineHeight: 1.25, letterSpacing: "-0.03em" }}>
              {report.startup_idea}
            </h2>
            <p style={{ margin: "10px 0 0", fontSize: 12, color: "#716e67", fontFamily: '"Geist Mono", monospace' }}>
              Created {new Date(report.created_at).toLocaleString()}
              {report.processing_time_ms ? ` · ${report.processing_time_ms}ms` : ""}
              {report.tokens_used ? ` · ${report.tokens_used} tokens` : ""}
            </p>
          </div>

          <div className={styles.scoreBox}>
            <span style={{ fontSize: 10, fontFamily: '"Geist Mono", monospace', letterSpacing: "0.08em", color: "#716e67" }}>
              FEASIBILITY SCORE
            </span>
            <div className={styles.scoreNum}>{report.feasibility_score ?? "—"}</div>
            <span style={{ fontSize: 10, fontFamily: '"Geist Mono", monospace', color: "#716e67" }}>
              OUT OF 10.0
            </span>
          </div>
        </div>
      </section>

      {report.status === "pending" || report.status === "processing" ? (
        <div className={styles.alertInfo}>
          This analysis is currently running ({report.status}). This page updates automatically when synthesis completes.
        </div>
      ) : report.status === "failed" ? (
        <div className={styles.alertError}>
          This analysis run failed. Click &ldquo;Re-run &amp; Refine&rdquo; above or verify your API key in Settings.
        </div>
      ) : (
        <>
          {/* Key Findings */}
          <section className={styles.formCard}>
            <div className={styles.formHeader}>
              <div>
                <h2>Key Executive Insights</h2>
                <p>Primary synthesis takeaways across market, customer, economics, and execution.</p>
              </div>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: 14 }}>
              {findings.map((finding, idx) => (
                <li key={idx} style={{ lineHeight: 1.55 }}>
                  {finding}
                </li>
              ))}
            </ul>
          </section>

          {/* 6 Analytical Dimensions */}
          <section className={styles.twoColGrid}>
            <article className={`${styles.card} ${styles.cardPeach}`}>
              <div>
                <span>01 / MARKET SIZE &amp; GROWTH</span>
                <h3>Market Analysis</h3>
                <p><strong>TAM:</strong> {m.tam || "N/A"}</p>
                <p><strong>SAM:</strong> {m.sam || "N/A"}</p>
                <p><strong>SOM:</strong> {m.som || "N/A"}</p>
                <p><strong>CAGR:</strong> {m.cagr || "N/A"}</p>
                <p style={{ marginTop: 8 }}>{m.summary || ""}</p>
              </div>
              <DimensionSources sources={m.sources || dimMap.market} />
            </article>

            <article className={`${styles.card} ${styles.cardLavender}`}>
              <div>
                <span>02 / CUSTOMER PERSONA</span>
                <h3>Customer Insights</h3>
                <p><strong>Primary Persona:</strong> {c.primary_persona || "N/A"}</p>
                <p><strong>Willingness to Pay:</strong> {c.willingness_to_pay || "N/A"}</p>
                {Array.isArray(c.pain_points) && c.pain_points.length > 0 && (
                  <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 12, color: "#555148" }}>
                    {c.pain_points.map((pt: string, i: number) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                )}
              </div>
              <DimensionSources sources={c.sources || dimMap.customer} />
            </article>

            <article className={`${styles.card} ${styles.cardMint}`}>
              <div>
                <span>03 / COMPETITIVE LANDSCAPE</span>
                <h3>Competition &amp; Moat</h3>
                <p>
                  <strong>Direct Rivals:</strong>{" "}
                  {Array.isArray(comp.direct_competitors) ? comp.direct_competitors.join(", ") : "N/A"}
                </p>
                <p>
                  <strong>Indirect Rivals:</strong>{" "}
                  {Array.isArray(comp.indirect_competitors) ? comp.indirect_competitors.join(", ") : "N/A"}
                </p>
                <p style={{ marginTop: 6 }}><strong>Defensibility / Moat:</strong> {comp.moat || "N/A"}</p>
              </div>
              <DimensionSources sources={comp.sources || dimMap.competitor} />
            </article>

            <article className={`${styles.card} ${styles.cardYellow}`}>
              <div>
                <span>04 / UNIT ECONOMICS</span>
                <h3>Business Model</h3>
                <p><strong>Revenue Model:</strong> {b.revenue_model || "N/A"}</p>
                <p><strong>Est. CAC:</strong> {b.expected_cac || "N/A"}</p>
                <p><strong>Est. LTV:</strong> {b.expected_ltv || "N/A"}</p>
                <p><strong>LTV / CAC Ratio:</strong> {b.ltv_cac_ratio || "N/A"}</p>
              </div>
              <DimensionSources sources={b.sources || dimMap.business} />
            </article>

            <article className={`${styles.card} ${styles.cardBlue}`}>
              <div>
                <span>05 / BUILDABILITY</span>
                <h3>Technical Feasibility</h3>
                <p><strong>Complexity:</strong> {t.complexity || "N/A"}</p>
                <p><strong>Scalability:</strong> {t.scalability || "N/A"}</p>
                {Array.isArray(t.stack_requirements) && t.stack_requirements.length > 0 && (
                  <div className={styles.chipRow} style={{ marginTop: 10 }}>
                    {t.stack_requirements.map((s: string, i: number) => (
                      <span key={i} className={styles.chip} style={{ cursor: "default" }}>
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <DimensionSources sources={t.sources || dimMap.technical} />
            </article>

            <article className={`${styles.card} ${styles.cardPink}`}>
              <div>
                <span>06 / RISK ASSESSMENT</span>
                <h3>Risks &amp; Mitigations</h3>
                <p><strong>Regulatory:</strong> {risk.regulatory_risk || "N/A"}</p>
                <p><strong>Operational:</strong> {risk.operational_risk || "N/A"}</p>
                <p style={{ marginTop: 6 }}><strong>Mitigation Plan:</strong> {risk.mitigation_strategy || "N/A"}</p>
              </div>
              <DimensionSources sources={risk.sources || dimMap.risk} />
            </article>
          </section>

          {/* Supporting Evidence Sources */}
          <section className={styles.formCard}>
            <div className={styles.formHeader}>
              <div>
                <h2>Supporting Evidence &amp; Retrieved Sources</h2>
                <p>Collected research snippets grounded during RAG synthesis.</p>
              </div>
            </div>
            {sources.length === 0 ? (
              <div className={styles.alertInfo}>No external source citations were attached to this report.</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {sources.map((src, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 14,
                      border: "1px solid #e8e2d9",
                      borderRadius: 8,
                      background: "#fcfaf6",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <strong style={{ fontSize: 13 }}>{src.title || `Source ${i + 1}`}</strong>
                        {src.source_type && (
                          <span className={`${styles.badge} ${styles.badgeNeutral}`}>{src.source_type}</span>
                        )}
                        {src.dimension && (
                          <span className={`${styles.badge} ${styles.badgeProceed}`}>{src.dimension}</span>
                        )}
                      </div>
                      {src.url && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: 11, color: "#aa594b", textDecoration: "underline" }}
                        >
                          Open source ↗
                        </a>
                      )}
                    </div>
                    {src.claim && (
                      <p style={{ margin: "6px 0 0", fontSize: 12, color: "#5f5a51", lineHeight: 1.5 }}>
                        {src.claim}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <Navbar title="Feasibility Report" />
        <Suspense fallback={<main className={styles.body}><div className={styles.alertInfo}>Loading report...</div></main>}>
          <ReportDetailContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
