"use client";

import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { api } from "@/lib/api";
import styles from "@/app/app-shell.module.css";

interface StepUpdate {
  step: string;
  progress: number;
  message: string;
}

const IDEA_PRESETS = [
  {
    label: "AI SOC2 Compliance",
    idea: "An AI-powered SaaS platform that automatically audits cloud infrastructure security compliance (AWS, GCP, Azure) and generates audit-ready SOC2 evidence for early-stage tech startups.",
    market: "B2B SaaS Startups in North America & EU",
    industry: "Cybersecurity & Compliance",
    stage: "Pre-Seed / Prototype",
    businessModel: "B2B SaaS Subscription",
  },
  {
    label: "Cold-Chain Telemetry",
    idea: "IoT sensor and predictive routing platform for pharmaceutical and perishable cold-chain fleets to prevent spoilage and lower fuel cost.",
    market: "Mid-size pharma & agri distributors in India",
    industry: "Logistics & Supply Chain",
    stage: "Idea / Concept",
    businessModel: "Hardware + SaaS",
  },
  {
    label: "Clinical Voice Intake",
    idea: "Multilingual voice-to-FHIR clinical intake assistant for independent outpatient clinics that captures patient symptoms and pre-fills EHR notes.",
    market: "Independent outpatient clinics in US & UK",
    industry: "HealthTech AI",
    stage: "MVP / Early Traction",
    businessModel: "Per-Seat SaaS",
  },
];

const ALL_LENSES = [
  "Market Size & Demand",
  "Customer Pain & WTP",
  "Competitors & Moat",
  "Unit Economics (CAC/LTV)",
  "Technical Feasibility",
  "Regulatory & Pilot Risks",
];

const MODEL_OPTIONS: Record<string, { value: string; label: string }[]> = {
  openrouter: [
    { value: "auto", label: "Auto Best Free/Routed Model" },
    { value: "recursive/flint-v1.1:free", label: "Recursive Flint v1.1 (Free)" },
    { value: "nvidia/nemotron-3.5-lightning:free", label: "NVIDIA Nemotron 3.5 Lightning (Free)" },
    { value: "nvidia/nemotron-3-ultra-550b-a55b:free", label: "NVIDIA Nemotron 3 Ultra 550B (Free)" },
    { value: "anthropic/claude-3.5-sonnet", label: "Anthropic Claude 3.5 Sonnet" },
    { value: "openai/gpt-4o", label: "OpenAI GPT-4o" },
    { value: "google/gemini-pro-1.5", label: "Google Gemini 1.5 Pro" },
  ],
  claude: [
    { value: "auto", label: "Claude 3.5 Sonnet (Default)" },
    { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet" },
  ],
  openai: [
    { value: "auto", label: "GPT-4o (Default)" },
    { value: "openai/gpt-4o", label: "OpenAI GPT-4o" },
  ],
  gemini: [
    { value: "auto", label: "Gemini Pro / Gemma 4" },
    { value: "google/gemini-pro-1.5", label: "Google Gemini 1.5 Pro" },
    { value: "google/gemma-4-26b-a4b-it:free", label: "Google Gemma 4 26B (Free)" },
  ],
};

function AnalyzeForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status } = useSession();

  const [startupIdea, setStartupIdea] = useState(searchParams?.get("idea") || "");
  const [targetMarket, setTargetMarket] = useState(searchParams?.get("market") || "");
  const [industry, setIndustry] = useState(searchParams?.get("industry") || "B2B SaaS / AI");
  const [stage, setStage] = useState(searchParams?.get("stage") || "Idea / Concept");
  const [businessModel, setBusinessModel] = useState("B2B SaaS Subscription");
  const [analysisDepth, setAnalysisDepth] = useState<"standard" | "deep">("standard");
  const [focusLenses, setFocusLENSES] = useState<string[]>(ALL_LENSES);

  const [selectedProvider, setSelectedProvider] = useState("openrouter");
  const [selectedModel, setSelectedModel] = useState("auto");
  const [hasCustomKey, setHasCustomKey] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentProgress, setCurrentProgress] = useState(0);
  const [currentStepMessage, setCurrentStepMessage] = useState("");
  const [stepLogs, setStepLogs] = useState<StepUpdate[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const token = session?.accessToken;
    if (!token) return;
    api
      .getMe(token)
      .then((me) => {
        if (me.preferred_llm) setSelectedProvider(me.preferred_llm);
        if (me.preferred_model) setSelectedModel(me.preferred_model);
        setHasCustomKey(me.has_api_key);
      })
      .catch(() => {});
  }, [session]);

  const toggleLens = (lens: string) => {
    setFocusLENSES((prev) =>
      prev.includes(lens) ? (prev.length > 1 ? prev.filter((l) => l !== lens) : prev) : [...prev, lens]
    );
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setIsAnalyzing(false);
    setCurrentStepMessage("Analysis cancelled by user.");
  };

  const handleRunAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = startupIdea.trim();
    if (trimmed.length < 10) {
      setErrorMessage("Please describe your startup idea in at least 10 characters.");
      return;
    }

    const token = session?.accessToken;
    if (!token) {
      setErrorMessage("Your session is not ready yet. Please wait a second or sign in again.");
      return;
    }

    setErrorMessage("");
    setIsAnalyzing(true);
    setCurrentProgress(5);
    setStepLogs([{ step: "submitting", progress: 5, message: "Submitting idea to RAG-LLM engine..." }]);
    setCurrentStepMessage("Submitting idea to LR Engine...");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const report = await api.submitAnalysis(token, {
        startupIdea: trimmed,
        targetMarket: targetMarket.trim() || undefined,
        industry,
        stage,
        businessModel,
        analysisDepth,
        focusLenses,
        customProvider: selectedProvider,
        customModel: selectedModel,
      });

      // Connect to live SSE stream in parallel with completion polling fallback
      const streamPromise = api
        .streamAnalysisProgress(
          token,
          report.id,
          (ev) => {
            if (typeof ev.progress === "number") {
              setCurrentProgress(ev.progress);
            }
            if (ev.message) {
              setCurrentStepMessage(ev.message);
              setStepLogs((prev) => {
                if (prev.some((p) => p.step === ev.step && p.message === ev.message)) return prev;
                return [...prev, { step: ev.step, progress: ev.progress ?? 0, message: ev.message! }];
              });
            }
          },
          controller.signal
        )
        .catch(() => {});

      for (let attempt = 0; attempt < 90; attempt++) {
        if (controller.signal.aborted) return;
        const detail = await api.getReport(token, report.id);
        if (detail.status === "completed") {
          setCurrentProgress(100);
          setCurrentStepMessage("Analysis complete! Opening report...");
          controller.abort();
          await new Promise((resolve) => setTimeout(resolve, 450));
          router.push(`/reports/${report.id}`);
          return;
        }
        if (detail.status === "failed") {
          controller.abort();
          throw new Error("The analysis pipeline failed. Check your API key in Settings or retry.");
        }
        await new Promise((resolve) => setTimeout(resolve, 1400));
      }
      await streamPromise;
      throw new Error("Analysis timed out waiting for completion.");
    } catch (error: unknown) {
      if (controller.signal.aborted) return;
      setIsAnalyzing(false);
      const msg = error instanceof Error ? error.message : "Analysis failed";
      setErrorMessage(msg);
      setCurrentStepMessage(msg);
      setStepLogs((prev) => [...prev, { step: "failed", progress: 0, message: msg }]);
    }
  };

  const providerModels = MODEL_OPTIONS[selectedProvider] || MODEL_OPTIONS.openrouter;

  return (
    <main className={styles.body} style={{ maxWidth: 960 }}>
      <form onSubmit={handleRunAnalysis} className={styles.formCard}>
        <div className={styles.formHeader}>
          <div>
            <h2>AI RAG Startup Feasibility Analyzer</h2>
            <p>
              Provide context, target geography, business model, and focus lenses for higher-precision retrieval.
            </p>
          </div>
          <span className={`${styles.badge} ${hasCustomKey ? styles.badgeProceed : styles.badgeNeutral}`}>
            {hasCustomKey ? "Custom API Key Active" : "Server OpenRouter Key"}
          </span>
        </div>

        {/* Starter Presets */}
        <div>
          <span
            style={{
              display: "block",
              fontSize: 10,
              fontFamily: '"Geist Mono", monospace',
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#716e67",
              marginBottom: 8,
            }}
          >
            Quick-fill example ideas
          </span>
          <div className={styles.chipRow}>
            {IDEA_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={styles.chip}
                disabled={isAnalyzing}
                onClick={() => {
                  setStartupIdea(preset.idea);
                  setTargetMarket(preset.market);
                  setIndustry(preset.industry);
                  setStage(preset.stage);
                  setBusinessModel(preset.businessModel);
                  setErrorMessage("");
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {errorMessage && <div className={styles.alertError}>{errorMessage}</div>}
        {status === "unauthenticated" && (
          <div className={styles.alertError}>
            You are signed out.{" "}
            <Link href="/login?callbackUrl=/analyze" style={{ textDecoration: "underline", fontWeight: 700 }}>
              Sign in to submit an idea
            </Link>
            .
          </div>
        )}

        {/* Startup Idea Textarea */}
        <div className={styles.field}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label htmlFor="startup-idea">Startup Idea / Value Proposition *</label>
            <span style={{ fontSize: 11, fontFamily: '"Geist Mono", monospace', color: startupIdea.trim().length < 10 ? "#9b352a" : "#6b665c" }}>
              {startupIdea.trim().length} / 5000 chars (min 10)
            </span>
          </div>
          <textarea
            id="startup-idea"
            value={startupIdea}
            onChange={(e) => {
              setStartupIdea(e.target.value);
              if (errorMessage) setErrorMessage("");
            }}
            disabled={isAnalyzing}
            required
            placeholder="Describe the core product, problem solved, target buyer, and differentiation..."
          />
        </div>

        {/* Market, Industry, Stage */}
        <div className={styles.formGridThree}>
          <div className={styles.field}>
            <label htmlFor="target-market">Target Market / Geography</label>
            <input
              id="target-market"
              type="text"
              value={targetMarket}
              onChange={(e) => setTargetMarket(e.target.value)}
              disabled={isAnalyzing}
              placeholder="e.g. B2B SMBs in US & EU"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="industry">Industry / Sector</label>
            <select
              id="industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              disabled={isAnalyzing}
            >
              <option value="B2B SaaS / AI">B2B SaaS / AI</option>
              <option value="FinTech">FinTech &amp; Payments</option>
              <option value="HealthTech AI">HealthTech &amp; Bio</option>
              <option value="Cybersecurity & Compliance">Cybersecurity &amp; Compliance</option>
              <option value="E-Commerce / Consumer">E-Commerce &amp; Consumer</option>
              <option value="Logistics & Supply Chain">Logistics &amp; Supply Chain</option>
              <option value="Climate & Energy">Climate &amp; Energy</option>
              <option value="EdTech">EdTech &amp; Workforce</option>
              <option value="Local Retail / Hospitality">Local Retail / Hospitality</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="stage">Startup Stage</label>
            <select
              id="stage"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              disabled={isAnalyzing}
            >
              <option value="Idea / Concept">Idea / Concept</option>
              <option value="Pre-Seed / Prototype">Pre-Seed / Prototype</option>
              <option value="MVP / Early Traction">MVP / Early Traction</option>
              <option value="Growth / Scaling">Growth / Scaling</option>
            </select>
          </div>
        </div>

        {/* Business Model, Depth, Provider, Model */}
        <div className={styles.formGridThree}>
          <div className={styles.field}>
            <label htmlFor="business-model">Business Model</label>
            <select
              id="business-model"
              value={businessModel}
              onChange={(e) => setBusinessModel(e.target.value)}
              disabled={isAnalyzing}
            >
              <option value="B2B SaaS Subscription">B2B SaaS Subscription</option>
              <option value="Marketplace / Take-rate">Marketplace / Take-rate</option>
              <option value="D2C / Subscription">D2C / Consumer Subscription</option>
              <option value="API / Usage-based">API / Usage-based Pricing</option>
              <option value="Hardware + SaaS">Hardware + SaaS</option>
              <option value="Services + Platform">Tech-Enabled Services</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="llm-provider">LLM Engine Provider</label>
            <select
              id="llm-provider"
              value={selectedProvider}
              onChange={(e) => {
                setSelectedProvider(e.target.value);
                setSelectedModel("auto");
              }}
              disabled={isAnalyzing}
            >
              <option value="openrouter">OpenRouter (Auto Best)</option>
              <option value="claude">Anthropic Claude</option>
              <option value="openai">OpenAI GPT-4o</option>
              <option value="gemini">Google Gemini</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="llm-model">Model Selection</label>
            <select
              id="llm-model"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              disabled={isAnalyzing}
            >
              {providerModels.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Analysis Depth & Focus Lenses */}
        <div className={styles.twoColGrid}>
          <div className={styles.field}>
            <label>Analysis Depth</label>
            <div className={styles.chipRow}>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => setAnalysisDepth("standard")}
                className={`${styles.chip} ${analysisDepth === "standard" ? styles.chipActive : ""}`}
              >
                Standard First Look (Top-5 RAG)
              </button>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => setAnalysisDepth("deep")}
                className={`${styles.chip} ${analysisDepth === "deep" ? styles.chipActive : ""}`}
              >
                Deep Synthesis (Top-8 RAG)
              </button>
            </div>
          </div>

          <div className={styles.field}>
            <label>Priority Evaluation Lenses</label>
            <div className={styles.chipRow}>
              {ALL_LENSES.map((lens) => {
                const active = focusLenses.includes(lens);
                return (
                  <button
                    key={lens}
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => toggleLens(lens)}
                    className={`${styles.chip} ${active ? styles.chipActive : ""}`}
                  >
                    {active ? "✓ " : ""}
                    {lens}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 6 }}>
          <button
            type="submit"
            disabled={isAnalyzing || startupIdea.trim().length < 10}
            className={styles.button}
            style={{ flex: 1, minWidth: 240, height: 48 }}
          >
            {isAnalyzing ? "Executing Live RAG + Multi-LLM Synthesis..." : "Synthesize Feasibility Report →"}
          </button>
          {isAnalyzing && (
            <button type="button" onClick={handleCancel} className={styles.buttonQuiet} style={{ height: 48 }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Live Progress Tracker */}
      {(isAnalyzing || stepLogs.length > 0) && (
        <section className={styles.progress} aria-live="polite">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <strong style={{ fontSize: 15, display: "block" }}>
                Live RAG-LLM Pipeline Execution
              </strong>
              <span style={{ fontSize: 12, color: "#716e67" }}>{currentStepMessage}</span>
            </div>
            <span style={{ fontSize: 24, fontWeight: 800, fontFamily: '"Geist Mono", monospace' }}>
              {currentProgress}%
            </span>
          </div>

          <div className={styles.progressBar}>
            <span style={{ width: `${currentProgress}%` }} />
          </div>

          <div className={styles.consoleBox}>
            {stepLogs.map((log, idx) => (
              <div key={idx} style={{ display: "flex", gap: 10 }}>
                <span style={{ color: "#e98771" }}>[{log.progress}%]</span>
                <span>{log.message}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default function AnalyzePage() {
  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <Navbar title="Launch Feasibility Analysis" />
        <Suspense fallback={<main className={styles.body}><div className={styles.alertInfo}>Loading analysis engine...</div></main>}>
          <AnalyzeForm />
        </Suspense>
      </div>
    </div>
  );
}
