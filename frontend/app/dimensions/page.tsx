"use client";

import Link from "next/link";
import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { SplitHoverText } from "@/components/KineticPrimitives";
import styles from "../home.module.css";

const DIMENSIONS = [
  {
    number: "01",
    name: "Market fit",
    detail: "Demand signals, TAM/SAM/SOM shape and room to grow",
    tone: "peach",
    outputs: ["TAM / SAM / SOM sizing", "Growth trajectory (CAGR)", "Demand urgency summary"],
    question: "Is the addressable market growing fast enough to support a new entrant?",
  },
  {
    number: "02",
    name: "Customer need",
    detail: "Who feels the problem, pain intensity and willingness to pay",
    tone: "lavender",
    outputs: ["Primary buyer persona", "Top 3 workflow pain points", "Estimated willingness to pay"],
    question: "Who has budget authority and urgent pain right now?",
  },
  {
    number: "03",
    name: "Competition",
    detail: "Direct rivals, indirect substitutes and defensible moat",
    tone: "mint",
    outputs: ["Direct category rivals", "Manual/indirect workarounds", "Defensibility & moat path"],
    question: "Why won't incumbents or spreadsheets easily neutralize your advantage?",
  },
  {
    number: "04",
    name: "Business model",
    detail: "Pricing logic, CAC, LTV and sustainable unit economics",
    tone: "yellow",
    outputs: ["Revenue & pricing structure", "Expected CAC range", "Expected LTV & LTV/CAC ratio"],
    question: "Do acquisition channels and retention support healthy margins?",
  },
  {
    number: "05",
    name: "Buildability",
    detail: "Technical complexity, stack requirements and scalability",
    tone: "blue",
    outputs: ["Implementation complexity", "Recommended core stack", "Operational scalability limits"],
    question: "Can a lean team ship a credible MVP without prohibitive infra cost?",
  },
  {
    number: "06",
    name: "Risks",
    detail: "Regulatory, operational and pilot assumptions to test first",
    tone: "pink",
    outputs: ["Regulatory / compliance gates", "Operational failure modes", "30-day pilot mitigation plan"],
    question: "What single risky assumption should be tested before committing capital?",
  },
];

export default function DimensionsPage() {
  const [activeNum, setActiveNum] = useState("01");
  const active = DIMENSIONS.find((d) => d.number === activeNum) || DIMENSIONS[0];

  return (
    <main className={styles.site}>
      <SiteHeader />

      <section className={styles.dimensions} style={{ paddingTop: 64 }}>
        <div className={styles.sectionIntro}>
          <span className={styles.sectionLabel}>02 / SIX WAYS TO LOOK</span>
          <h2>
            A thoughtful first look,<br />
            <em>from every angle.</em>
          </h2>
          <p>
            Select any lens below to inspect the exact criteria LR Engine evaluates and synthesizes.
          </p>
        </div>

        <div className={styles.dimensionGrid}>
          {DIMENSIONS.map((item) => (
            <button
              key={item.number}
              type="button"
              onClick={() => setActiveNum(item.number)}
              className={`${styles.dimension} ${styles[item.tone]}`}
              style={{
                textAlign: "left",
                cursor: "pointer",
                border: activeNum === item.number ? "2px solid #24231f" : undefined,
              }}
            >
              <span className={styles.dimensionNumber}>{item.number}</span>
              <div>
                <h3>{item.name}</h3>
                <p>{item.detail}</p>
              </div>
              <span className={styles.dimensionArrow}>
                {activeNum === item.number ? "Selected ✓" : "Inspect →"}
              </span>
            </button>
          ))}
        </div>

        {/* Selected Lens Inspector */}
        <div
          style={{
            marginTop: 24,
            padding: 26,
            borderRadius: 12,
            border: "1px solid #dcd6cc",
            background: "#fffdfa",
            display: "grid",
            gridTemplateColumns: "1.2fr .8fr",
            gap: 24,
            alignItems: "center",
          }}
        >
          <div>
            <span className={styles.sectionLabel}>LENS {active.number} / RUBRIC</span>
            <h3 style={{ margin: "10px 0 8px", fontSize: 26, letterSpacing: "-0.04em" }}>
              {active.name}
            </h3>
            <p style={{ margin: "0 0 14px", color: "#68645b", fontSize: 14, lineHeight: 1.6 }}>
              <strong>Core diagnostic question:</strong> {active.question}
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/analyze" className={styles.primaryButton}>
                <SplitHoverText text="Test my idea across all 6" /> <span>→</span>
              </Link>
              <Link href="/playbooks" className={styles.inlineLink} style={{ alignSelf: "center" }}>
                Browse starter playbooks <span>↗</span>
              </Link>
            </div>
          </div>

          <div
            style={{
              padding: 18,
              borderRadius: 10,
              background: "#f7f3ec",
              border: "1px solid #e5ded2",
            }}
          >
            <span className={styles.sectionLabel}>GENERATED REPORT FIELDS</span>
            <ul style={{ margin: "12px 0 0", paddingLeft: 18, display: "grid", gap: 8, fontSize: 13 }}>
              {active.outputs.map((out) => (
                <li key={out}>{out}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
