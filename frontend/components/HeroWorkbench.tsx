"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { HoverForce, SplitHoverText } from "./KineticPrimitives";
import styles from "../app/home.module.css";

const SAMPLE_IDEAS = [
  {
    label: "AI SOC2 SaaS",
    idea: "An AI-powered SaaS platform that automatically audits cloud infrastructure compliance across AWS, GCP, and Azure and generates audit-ready SOC2 evidence for seed-stage startups.",
    market: "B2B SaaS startups in North America & EU",
    industry: "Cybersecurity & Compliance",
    stage: "Pre-Seed / MVP",
  },
  {
    label: "Cold-Chain Logistics",
    idea: "IoT + predictive routing platform for perishable pharmaceutical and farm-to-retail cold-chain fleets to prevent spoilage and reduce fuel waste by 22%.",
    market: "Mid-size pharma & agri distributors in India",
    industry: "Logistics & Supply Chain",
    stage: "Idea / Concept",
  },
  {
    label: "Clinical Intake Copilot",
    idea: "Multilingual voice-to-FHIR clinical intake assistant for independent outpatient clinics that summarizes patient history and pre-fills EHR notes before the doctor enters.",
    market: "Independent medical clinics in US & UK",
    industry: "HealthTech AI",
    stage: "Prototype",
  },
];

const PIPELINE_STEPS = [
  { code: "01", title: "Live Market Collection", detail: "Queries real market, competitor & pricing sources" },
  { code: "02", title: "ChromaDB RAG Indexing", detail: "Chunks and embeds retrieved evidence by vector cosine" },
  { code: "03", title: "6-Dimension Synthesis", detail: "Scores Market, Customer, Moat, Economics, Tech & Risk" },
];

export default function HeroWorkbench() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"launch" | "lenses" | "pipeline">("launch");
  const [idea, setIdea] = useState("");
  const [market, setMarket] = useState("");
  const [industry, setIndustry] = useState("B2B SaaS / AI");
  const [stage, setStage] = useState("Idea / Concept");
  const [error, setError] = useState("");

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = idea.trim();
    if (trimmed.length < 10) {
      setError("Please describe your startup idea in at least 10 characters.");
      return;
    }
    setError("");
    const params = new URLSearchParams({
      idea: trimmed,
      ...(market.trim() ? { market: market.trim() } : {}),
      industry,
      stage,
    });
    router.push(`/analyze?${params.toString()}`);
  };

  return (
    <div className={styles.workbenchWrap} aria-label="Interactive startup validation workbench">
      <HoverForce className={`${styles.floatingChip} ${styles.chipTop}`} threshold={160} animationDistance={10}>
        <span>live rag retrieval</span>
      </HoverForce>

      <div className={styles.workbenchCard}>
        {/* Top bar */}
        <div className={styles.workbenchTop}>
          <div className={styles.workbenchBrand}>
            <span className={styles.paperLogo}>lr</span>
            <span>WORKBENCH / LIVE</span>
          </div>
          <div className={styles.workbenchTabs} role="tablist" aria-label="Workbench mode">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "launch"}
              onClick={() => setActiveTab("launch")}
              className={`${styles.tabBtn} ${activeTab === "launch" ? styles.tabBtnActive : ""}`}
            >
              Submit idea
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "lenses"}
              onClick={() => setActiveTab("lenses")}
              className={`${styles.tabBtn} ${activeTab === "lenses" ? styles.tabBtnActive : ""}`}
            >
              6 Lenses
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "pipeline"}
              onClick={() => setActiveTab("pipeline")}
              className={`${styles.tabBtn} ${activeTab === "pipeline" ? styles.tabBtnActive : ""}`}
            >
              RAG flow
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "launch" && (
            <motion.form
              key="launch"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              onSubmit={handleLaunch}
              className={styles.workbenchForm}
            >
              <div className={styles.presetRow}>
                <span className={styles.presetLabel}>Try preset:</span>
                {SAMPLE_IDEAS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    className={styles.presetPill}
                    onClick={() => {
                      setIdea(sample.idea);
                      setMarket(sample.market);
                      setIndustry(sample.industry);
                      setStage(sample.stage);
                      setError("");
                    }}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              <label className={styles.wbLabel} htmlFor="hero-idea-input">
                Startup Idea / Value Proposition *
              </label>
              <textarea
                id="hero-idea-input"
                value={idea}
                onChange={(e) => {
                  setIdea(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Describe what you're building, who it helps, and how it creates value..."
                className={styles.wbTextarea}
                rows={4}
              />

              <div className={styles.wbRow}>
                <div>
                  <label className={styles.wbLabel} htmlFor="hero-market-input">
                    Target Market
                  </label>
                  <input
                    id="hero-market-input"
                    type="text"
                    value={market}
                    onChange={(e) => setMarket(e.target.value)}
                    placeholder="e.g. SMBs in US & India"
                    className={styles.wbInput}
                  />
                </div>
                <div>
                  <label className={styles.wbLabel} htmlFor="hero-stage-select">
                    Stage
                  </label>
                  <select
                    id="hero-stage-select"
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    className={styles.wbSelect}
                  >
                    <option value="Idea / Concept">Idea / Concept</option>
                    <option value="Pre-Seed / MVP">Pre-Seed / MVP</option>
                    <option value="Prototype">Prototype</option>
                    <option value="Early Traction">Early Traction</option>
                  </select>
                </div>
              </div>

              {error && <p className={styles.wbError}>{error}</p>}

              <div className={styles.wbFooter}>
                <span className={styles.wbMeta}>
                  {idea.trim().length}/5000 chars · 6-lens RAG analysis
                </span>
                <button type="submit" className={styles.wbSubmit}>
                  <SplitHoverText text="Validate idea" /> <span>→</span>
                </button>
              </div>
            </motion.form>
          )}

          {activeTab === "lenses" && (
            <motion.div
              key="lenses"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className={styles.wbPanelList}
            >
              {[
                ["01", "Market Size & CAGR", "TAM, SAM, SOM & demand trajectory"],
                ["02", "Customer Persona", "Core pain points & willingness to pay"],
                ["03", "Competitor Moat", "Direct/indirect rivals & defensibility"],
                ["04", "Unit Economics", "Revenue model, CAC, LTV & LTV/CAC ratio"],
                ["05", "Technical Feasibility", "Architecture complexity & stack needs"],
                ["06", "Risks & Mitigation", "Regulatory, operational & 30-day pilot plan"],
              ].map(([num, title, desc]) => (
                <div key={num} className={styles.wbListItem}>
                  <span className={styles.wbNum}>{num}</span>
                  <div>
                    <strong>{title}</strong>
                    <small>{desc}</small>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setActiveTab("launch")}
                className={styles.wbSubmit}
                style={{ width: "100%", marginTop: 8 }}
              >
                <SplitHoverText text="Test your own idea" /> <span>→</span>
              </button>
            </motion.div>
          )}

          {activeTab === "pipeline" && (
            <motion.div
              key="pipeline"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className={styles.wbPanelList}
            >
              {PIPELINE_STEPS.map((step) => (
                <div key={step.code} className={styles.wbPipelineRow}>
                  <span className={styles.wbNum}>{step.code}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <small>{step.detail}</small>
                  </div>
                  <span className={styles.wbStatusBadge}>LIVE</span>
                </div>
              ))}
              <div className={styles.wbTerminal}>
                <code>$ rag-engine --collect --embed-chroma --synthesize 6-lenses</code>
                <span>Streams SSE progress &amp; stores encrypted per-user reports.</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("launch")}
                className={styles.wbSubmit}
                style={{ width: "100%", marginTop: 8 }}
              >
                <SplitHoverText text="Open idea launcher" /> <span>→</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <HoverForce className={`${styles.floatingChip} ${styles.chipBottom}`} threshold={160} animationDistance={10} mode="repel">
        <span>evidence-backed verdict</span>
      </HoverForce>
    </div>
  );
}
