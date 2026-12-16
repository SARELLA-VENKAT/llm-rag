"use client";

import Link from "next/link";
import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { SplitHoverText } from "@/components/KineticPrimitives";
import styles from "../home.module.css";

const ARCHITECTURE_PILLARS = [
  {
    id: "001",
    tag: "001 / LIVE COLLECTION",
    title: "Dynamic Market Scraping",
    summary:
      "Builds tailored queries from your exact startup idea, target geography, and sector instead of generic static templates.",
    details: [
      "Extracts core value proposition keywords and target region dynamically",
      "Concurrently fetches market demand, competitor alternatives, and pricing signals",
      "Deduplicates retrieved URLs and preserves provenance citations for the final report",
    ],
  },
  {
    id: "002",
    tag: "002 / VECTOR RAG",
    title: "ChromaDB Semantic Grounding",
    summary:
      "Chunks and embeds collected web research per report ID so the LLM reasons over real retrieved context.",
    details: [
      "Overlapping word-window chunking with per-report metadata isolation",
      "Cosine similarity top-K retrieval (Top-5 Standard, Top-8 Deep Synthesis)",
      "Timeout-guarded embedding runtime so analyses complete reliably even under load",
    ],
  },
  {
    id: "003",
    tag: "003 / MULTI-LLM",
    title: "Flexible Model Routing",
    summary:
      "Use OpenRouter auto-routing across high-performing models or bring your own AES-256 encrypted API key.",
    details: [
      "Supports OpenRouter, Claude 3.5 Sonnet, OpenAI GPT-4o, and Google Gemini",
      "Strict JSON parsing with lenient repair and automatic model failover",
      "Real-time SSE progress streaming and token usage tracking per user",
    ],
  },
];

export default function ApproachPage() {
  const [selectedId, setSelectedId] = useState("001");
  const active = ARCHITECTURE_PILLARS.find((p) => p.id === selectedId) || ARCHITECTURE_PILLARS[0];

  return (
    <main className={styles.site}>
      <SiteHeader />

      <section className={styles.promise} style={{ paddingTop: 64 }}>
        <div className={styles.promiseAside}>
          <span>01 / OUR APPROACH</span>
          <span className={styles.asideGlyph}>✳</span>
        </div>
        <div className={styles.promiseMain}>
          <h2>
            Planning a business is a lot.<br />
            <em>Start with one clear question.</em>
          </h2>
          <p>
            Research is scattered. Advice can sound certain before the evidence is there.
            LR Engine gives your idea a structured first look, retrieves live market signals,
            and turns unknowns into concrete pilot experiments.
          </p>

          <div className={styles.architectureTabs}>
            {ARCHITECTURE_PILLARS.map((pillar) => (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setSelectedId(pillar.id)}
                className={`${styles.archCard} ${
                  selectedId === pillar.id ? styles.archCardActive : ""
                }`}
                style={{ cursor: "pointer" }}
              >
                <span className={styles.sectionLabel}>{pillar.tag}</span>
                <h3 style={{ margin: "10px 0 6px", fontSize: 17, letterSpacing: "-0.03em" }}>
                  {pillar.title}
                </h3>
                <p style={{ margin: 0, fontSize: 12, color: "#68645b" }}>{pillar.summary}</p>
              </button>
            ))}
          </div>

          <div
            style={{
              marginTop: 18,
              padding: 22,
              borderRadius: 10,
              border: "1px solid #dfd7cb",
              background: "#fffdfa",
            }}
          >
            <span className={styles.sectionLabel}>{active.tag} · SPECIFICATION</span>
            <h3 style={{ margin: "8px 0 10px", fontSize: 20 }}>{active.title}</h3>
            <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6, color: "#57534a", fontSize: 13 }}>
              {active.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.method}>
        <div className={styles.methodCopy}>
          <span className={styles.sectionLabel}>END-TO-END PIPELINE</span>
          <h2>
            Research in.<br />
            <em>Perspective out.</em>
          </h2>
          <p>
            Every stage streams live updates to the Analyzer console and stores structured
            6-dimension JSON plus source URLs in your private workspace.
          </p>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
            <Link href="/analyze" className={styles.primaryButton}>
              <SplitHoverText text="Start a first look" /> <span>→</span>
            </Link>
            <Link href="/dimensions" className={styles.inlineLink}>
              Inspect 6 lenses <span>↗</span>
            </Link>
          </div>
        </div>
        <div className={styles.flow}>
          <div className={styles.flowStep}>
            <span>01</span>
            <div>
              <b>Your idea &amp; parameters</b>
              <small>Concept, target market, industry, stage, business model &amp; focus lenses</small>
            </div>
            <i>↘</i>
          </div>
          <div className={styles.connector}>concurrent search · semantic indexing</div>
          <div className={styles.flowStep}>
            <span>02</span>
            <div>
              <b>Evidence &amp; RAG context</b>
              <small>Live market &amp; competitor snippets retrieved from ChromaDB</small>
            </div>
            <i>↘</i>
          </div>
          <div className={styles.connector}>structured synthesis · six dimensions</div>
          <div className={styles.flowStep}>
            <span>03</span>
            <div>
              <b>Actionable feasibility report</b>
              <small>Score, verdict, citations, unit economics &amp; 30-day pilot plan</small>
            </div>
            <i>✓</i>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
