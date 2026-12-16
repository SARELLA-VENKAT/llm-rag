"use client";

import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { api, KnowledgeSourceItem, ReportSummary } from "@/lib/api";
import styles from "@/app/app-shell.module.css";

function badgeClass(rec: string | null) {
  if (rec === "proceed") return `${styles.badge} ${styles.badgeProceed}`;
  if (rec === "improve") return `${styles.badge} ${styles.badgeImprove}`;
  if (rec === "not_viable") return `${styles.badge} ${styles.badgeNotViable}`;
  return `${styles.badge} ${styles.badgeNeutral}`;
}

export default function ReportsListPage() {
  const [activeTab, setActiveTab] = useState<"reports" | "sources">("reports");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterVerdict, setFilterVerdict] = useState("all");
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { data: session, status } = useSession();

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
        const [fetchedReports, fetchedSources] = await Promise.all([
          api.listReports(token),
          api.listKnowledgeSources(token).catch(() => []),
        ]);
        if (active) {
          setReports(fetchedReports);
          setKnowledgeSources(fetchedSources);
        }
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load reports");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [session, status]);

  const handleDelete = async (id: string) => {
    const token = session?.accessToken;
    if (!token) return;
    setDeletingId(id);
    try {
      await api.deleteReport(token, id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete report");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredReports = reports.filter((r) => {
    const matchesSearch = r.startup_idea.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter =
      filterVerdict === "all" ||
      r.recommendation === filterVerdict ||
      r.status === filterVerdict;
    return matchesSearch && matchesFilter;
  });

  const filteredSources = knowledgeSources.filter((s) =>
    `${s.title || ""} ${s.source_type || ""}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <Navbar title="Reports & Knowledge Records" />

        <main className={styles.body}>
          {/* Controls & Tabs Bar */}
          <div className={styles.formCard} style={{ padding: "18px 22px" }}>
            <div className={styles.chipRow} style={{ marginBottom: 4 }}>
              <button
                type="button"
                onClick={() => setActiveTab("reports")}
                className={`${styles.chip} ${activeTab === "reports" ? styles.chipActive : ""}`}
              >
                Feasibility Reports ({reports.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("sources")}
                className={`${styles.chip} ${activeTab === "sources" ? styles.chipActive : ""}`}
              >
                Knowledge Sources &amp; RAG Records ({knowledgeSources.length})
              </button>
            </div>

            <div className={styles.searchRow}>
              <input
                type="text"
                placeholder={
                  activeTab === "reports"
                    ? "Search startup ideas..."
                    : "Search ingested knowledge sources..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {activeTab === "reports" ? (
                <select
                  value={filterVerdict}
                  onChange={(e) => setFilterVerdict(e.target.value)}
                >
                  <option value="all">All Verdicts &amp; Statuses</option>
                  <option value="proceed">Proceed Only</option>
                  <option value="improve">Improve Only</option>
                  <option value="not_viable">Not Viable Only</option>
                  <option value="failed">Failed Runs</option>
                </select>
              ) : (
                <span className={`${styles.badge} ${styles.badgeNeutral}`}>
                  PostgreSQL + ChromaDB
                </span>
              )}
              <Link href="/analyze" className={styles.button}>
                + New Analysis
              </Link>
            </div>
          </div>

          {error && <div className={styles.alertError}>{error}</div>}

          {loading ? (
            <div className={styles.alertInfo}>Loading saved reports and knowledge records...</div>
          ) : activeTab === "sources" ? (
            filteredSources.length === 0 ? (
              <div className={styles.formCard}>
                <h3 style={{ margin: 0 }}>No knowledge sources recorded yet</h3>
                <p style={{ margin: 0, color: "#716e67", fontSize: 13 }}>
                  Run an analysis to ingest live news, Wikipedia, and OpenStreetMap POI sources into the database.
                </p>
              </div>
            ) : (
              <section className={styles.formCard}>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Source Type</th>
                        <th>Title</th>
                        <th>Chunks</th>
                        <th>SHA-256</th>
                        <th>Ingested</th>
                        <th>Link</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSources.map((src) => (
                        <tr key={src.id}>
                          <td>
                            <span className={`${styles.badge} ${styles.badgeNeutral}`}>
                              {src.source_type || "general"}
                            </span>
                          </td>
                          <td style={{ maxWidth: 360 }}>{src.title || "Untitled"}</td>
                          <td>{src.chunk_count ?? 1}</td>
                          <td>
                            <code>{(src.content_hash || "").slice(0, 10)}…</code>
                          </td>
                          <td>{new Date(src.created_at).toLocaleString()}</td>
                          <td>
                            {src.url ? (
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: "#aa594b", textDecoration: "underline", fontWeight: 600 }}
                              >
                                Open ↗
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )
          ) : filteredReports.length === 0 ? (
            <div className={styles.formCard}>
              <h3 style={{ margin: 0 }}>No matching reports found</h3>
              <p style={{ margin: 0, color: "#716e67", fontSize: 13 }}>
                {reports.length === 0
                  ? "Submit your first startup idea to generate a structured 6-lens feasibility report."
                  : "Try clearing your search or verdict filter."}
              </p>
              <div>
                <Link href="/analyze" className={styles.button}>
                  Launch New Analysis →
                </Link>
              </div>
            </div>
          ) : (
            <div className={styles.reportGrid}>
              {filteredReports.map((report) => (
                <article key={report.id} className={styles.reportCard}>
                  <div>
                    <div className={styles.meta}>
                      <span className={badgeClass(report.recommendation)}>
                        {report.recommendation || report.status}
                      </span>
                      <strong>Score: {report.feasibility_score ?? "—"} / 10</strong>
                    </div>
                    <h3>{report.startup_idea}</h3>
                  </div>

                  <div>
                    <div className={styles.meta} style={{ marginBottom: 12 }}>
                      <span>{new Date(report.created_at).toLocaleString()}</span>
                      <span>{report.status}</span>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Link
                        href={`/reports/${report.id}`}
                        className={styles.buttonQuiet}
                        style={{ flex: 1, height: 38 }}
                      >
                        Read Report →
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(report.id)}
                        disabled={deletingId === report.id}
                        className={styles.buttonDanger}
                        style={{ height: 38, padding: "0 12px" }}
                      >
                        {deletingId === report.id ? "…" : "Delete"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
