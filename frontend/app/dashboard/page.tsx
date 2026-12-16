"use client";

import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { api, ReportSummary, UserProfile } from "@/lib/api";
import styles from "@/app/app-shell.module.css";

function badgeClass(rec: string | null) {
  if (rec === "proceed") return `${styles.badge} ${styles.badgeProceed}`;
  if (rec === "improve") return `${styles.badge} ${styles.badgeImprove}`;
  if (rec === "not_viable") return `${styles.badge} ${styles.badgeNotViable}`;
  return `${styles.badge} ${styles.badgeNeutral}`;
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [ideaInput, setIdeaInput] = useState("");
  const [marketInput, setMarketInput] = useState("");
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = session?.accessToken;
    if (status === "loading") return;
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const [meData, reportsData] = await Promise.all([
          api.getMe(token),
          api.listReports(token),
        ]);
        if (!active) return;
        setProfile(meData);
        setReports(reportsData);
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : "Could not load workspace data.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [session, status]);

  const completed = reports.filter((r) => r.status === "completed");
  const avgScore =
    completed.length > 0
      ? (
          completed.reduce((sum, r) => sum + Number(r.feasibility_score || 0), 0) /
          completed.length
        ).toFixed(1)
      : "—";
  const proceedCount = completed.filter((r) => r.recommendation === "proceed").length;

  const handleQuickLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ideaInput.trim();
    if (trimmed.length < 10) {
      setError("Enter at least 10 characters to launch an analysis.");
      return;
    }
    const params = new URLSearchParams({
      idea: trimmed,
      ...(marketInput.trim() ? { market: marketInput.trim() } : {}),
    });
    router.push(`/analyze?${params.toString()}`);
  };

  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <Navbar title="Workspace Overview" />
        <main className={styles.body}>
          <section className={styles.hero}>
            <small>START WITH A QUESTION</small>
            <h2>What could your idea become?</h2>
            <p>
              Describe the problem, audience, and market you have in mind. LR Engine
              collects live market signals, indexes evidence in RAG, and synthesizes a
              6-lens feasibility report.
            </p>
            <div className={styles.heroActions}>
              <Link
                href={
                  ideaInput.trim()
                    ? `/analyze?${new URLSearchParams({
                        idea: ideaInput.trim(),
                        ...(marketInput.trim() ? { market: marketInput.trim() } : {}),
                      }).toString()}`
                    : "/analyze"
                }
                className={styles.button}
              >
                Open full analyzer <span>→</span>
              </Link>
              <Link href="/reports" className={styles.buttonQuiet}>
                Browse reports ({reports.length})
              </Link>
              <Link href="/settings" className={styles.buttonQuiet}>
                LLM &amp; API settings
              </Link>
            </div>
          </section>

          {/* Live Workspace KPIs */}
          <section className={styles.gridFour} aria-label="Workspace statistics">
            <article className={`${styles.card} ${styles.cardPeach}`}>
              <span>01 / ANALYSES</span>
              <div className={styles.kpiValue}>{loading ? "…" : reports.length}</div>
              <p>Total feasibility runs saved</p>
            </article>
            <article className={`${styles.card} ${styles.cardLavender}`}>
              <span>02 / AVG SCORE</span>
              <div className={styles.kpiValue}>{loading ? "…" : avgScore}</div>
              <p>Mean score across completed reports</p>
            </article>
            <article className={`${styles.card} ${styles.cardMint}`}>
              <span>03 / PROCEED</span>
              <div className={styles.kpiValue}>{loading ? "…" : proceedCount}</div>
              <p>Ideas rated ready to proceed</p>
            </article>
            <article className={`${styles.card} ${styles.cardYellow}`}>
              <span>04 / ENGINE</span>
              <div className={styles.kpiValue} style={{ fontSize: 18, marginTop: 16 }}>
                {profile?.has_api_key ? "Custom Key" : "Server Key"}
              </div>
              <p>
                Provider: {profile?.preferred_llm || "openrouter"} (
                {profile?.preferred_model || "auto"})
              </p>
            </article>
          </section>

          {/* Quick Idea Launcher */}
          <form onSubmit={handleQuickLaunch} className={styles.formCard}>
            <div className={styles.formHeader}>
              <div>
                <h2>Quick Idea Launcher</h2>
                <p>Draft your concept here and jump directly into the configured RAG pipeline.</p>
              </div>
              <button type="submit" className={styles.button}>
                Launch Analysis →
              </button>
            </div>

            {error && <div className={styles.alertError}>{error}</div>}

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="idea-input">Startup idea / value proposition *</label>
                <textarea
                  id="idea-input"
                  value={ideaInput}
                  onChange={(e) => {
                    setIdeaInput(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="e.g. An AI-powered SaaS platform that automates SOC2 cloud security audits for seed-stage tech startups"
                  style={{ minHeight: 110 }}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="market-input">Target market / geography</label>
                <input
                  id="market-input"
                  type="text"
                  value={marketInput}
                  onChange={(e) => setMarketInput(e.target.value)}
                  placeholder="e.g. B2B SaaS in North America & EU"
                />
                <span style={{ fontSize: 11, color: "#716e67", marginTop: 6 }}>
                  Tip: You can configure industry, stage, business model, focus lenses, and LLM model on the Analyze screen.
                </span>
              </div>
            </div>
          </form>

          {/* Recent Reports */}
          <section className={styles.formCard}>
            <div className={styles.formHeader}>
              <div>
                <h2>Recent Feasibility Reports</h2>
                <p>Latest assessments generated by your workspace.</p>
              </div>
              <Link href="/reports" className={styles.buttonQuiet}>
                View all →
              </Link>
            </div>

            {loading ? (
              <div className={styles.alertInfo}>Loading recent reports...</div>
            ) : reports.length === 0 ? (
              <div className={styles.alertInfo}>
                No reports yet. Enter a startup idea above or open the{" "}
                <Link href="/analyze" style={{ textDecoration: "underline", fontWeight: 700 }}>
                  Analyzer
                </Link>{" "}
                to run your first feasibility report.
              </div>
            ) : (
              <div className={styles.reportGrid}>
                {reports.slice(0, 6).map((report) => (
                  <article key={report.id} className={styles.reportCard}>
                    <div>
                      <div className={styles.meta}>
                        <span className={badgeClass(report.recommendation)}>
                          {report.recommendation || report.status}
                        </span>
                        <strong>{report.feasibility_score ?? "—"} / 10</strong>
                      </div>
                      <h3>{report.startup_idea}</h3>
                    </div>
                    <div className={styles.meta}>
                      <span>{new Date(report.created_at).toLocaleDateString()}</span>
                      <Link
                        href={`/reports/${report.id}`}
                        style={{ fontWeight: 700, color: "#24231f", textDecoration: "none" }}
                      >
                        Open report →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
