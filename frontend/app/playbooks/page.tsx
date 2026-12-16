"use client";

import Link from "next/link";
import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { BlossomCarousel, SplitHoverText } from "@/components/KineticPrimitives";
import styles from "../home.module.css";

const PLAYBOOKS = [
  {
    tag: "PLAYBOOK 01",
    category: "B2B SaaS",
    title: "B2B SaaS Compliance Copilot",
    summary: "Evaluate enterprise procurement hurdles, incumbent moat, and automated SOC2 pricing power.",
    href: "/analyze?idea=An+AI-powered+SaaS+platform+that+automates+cloud+compliance+and+SOC2+evidence+for+seed+startups&market=B2B+SaaS+North+America&industry=Cybersecurity+%26+Compliance&stage=Pre-Seed+%2F+Prototype",
  },
  {
    tag: "PLAYBOOK 02",
    category: "Logistics",
    title: "Cold-Chain Pharma Telemetry",
    summary: "Assess IoT hardware complexity, distributor CAC, and regulatory risk in perishable logistics.",
    href: "/analyze?idea=IoT+and+predictive+routing+platform+for+perishable+pharma+cold-chain+fleets+to+reduce+spoilage&market=Pharma+distributors+in+India&industry=Logistics+%26+Supply+Chain&stage=Idea+%2F+Concept",
  },
  {
    tag: "PLAYBOOK 03",
    category: "HealthTech",
    title: "Voice-to-FHIR Clinical Intake",
    summary: "Test outpatient clinic willingness-to-pay, HIPAA constraints, and EHR integration scope.",
    href: "/analyze?idea=Multilingual+voice-to-FHIR+clinical+intake+assistant+for+independent+outpatient+clinics&market=Independent+clinics+US+%26+UK&industry=HealthTech+AI&stage=MVP+%2F+Early+Traction",
  },
  {
    tag: "PLAYBOOK 04",
    category: "FinTech",
    title: "Fintech Treasury Automation",
    summary: "Examine compliance gates, yield spread unit economics, and CFO switching friction.",
    href: "/analyze?idea=Automated+multi-currency+treasury+and+idle+cash+sweep+copilot+for+mid-market+importers&market=Mid-market+exporters+globally&industry=FinTech&stage=Idea+%2F+Concept",
  },
  {
    tag: "PLAYBOOK 05",
    category: "EdTech",
    title: "Adaptive Coding Cohort Coach",
    summary: "Validate B2B upskilling budgets, completion retention, and mentor-to-student unit economics.",
    href: "/analyze?idea=AI+pair-programming+and+project+review+copilot+for+university+and+bootcamp+engineering+cohorts&market=Higher+education+and+bootcamps+globally&industry=EdTech&stage=Pre-Seed+%2F+Prototype",
  },
  {
    tag: "PLAYBOOK 06",
    category: "ClimateTech",
    title: "Commercial HVAC Peak Optimizer",
    summary: "Analyze utility demand-charge savings, BMS integration hurdles, and ESCO partnerships.",
    href: "/analyze?idea=AI+energy+optimization+overlay+for+commercial+building+HVAC+systems+to+cut+peak+utility+tariffs&market=Commercial+real+estate+operators+in+EU+%26+US&industry=Climate+%26+Energy&stage=Idea+%2F+Concept",
  },
];

const CATEGORIES = ["All", "B2B SaaS", "Logistics", "HealthTech", "FinTech", "EdTech", "ClimateTech"];

export default function PlaybooksPage() {
  const [category, setCategory] = useState("All");
  const filtered =
    category === "All" ? PLAYBOOKS : PLAYBOOKS.filter((p) => p.category === category);

  return (
    <main className={styles.site}>
      <SiteHeader />

      <section className={styles.dimensions} style={{ paddingTop: 64 }}>
        <div className={styles.sectionIntro} style={{ marginBottom: 24 }}>
          <span className={styles.sectionLabel}>03 / STARTUP PLAYBOOKS</span>
          <h2>
            Launch from a template,<br />
            <em>or drag to explore.</em>
          </h2>
          <p>
            Click any starter scenario to pre-load it into the full Feasibility Analyzer with market and stage parameters.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={styles.presetPill}
              style={{
                padding: "7px 14px",
                fontSize: 12,
                background: category === cat ? "#24231f" : undefined,
                color: category === cat ? "#fcfaf6" : undefined,
                borderColor: category === cat ? "#24231f" : undefined,
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <BlossomCarousel label="Startup validation playbooks">
          {filtered.map((pb) => (
            <Link
              key={pb.tag}
              href={pb.href}
              className={styles.carouselCard}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div>
                <span className={styles.dimensionNumber}>
                  {pb.tag} · {pb.category}
                </span>
                <h3 style={{ margin: "14px 0 8px", fontSize: 19, letterSpacing: "-0.03em" }}>
                  {pb.title}
                </h3>
                <p style={{ margin: 0, fontSize: 12, color: "#68645b", lineHeight: 1.55 }}>
                  {pb.summary}
                </p>
              </div>
              <span style={{ fontSize: 12, fontWeight: 650, color: "#bf695a", marginTop: 18 }}>
                Test this scenario ↗
              </span>
            </Link>
          ))}
        </BlossomCarousel>
      </section>

      <section className={styles.closing}>
        <div className={styles.flower}>✳</div>
        <span>BRING YOUR OWN CONCEPT</span>
        <h2>
          Make room for<br />
          <em>what’s possible.</em>
        </h2>
        <p>Start with your own rough idea and get a 6-lens report in under a minute.</p>
        <Link href="/analyze" className={styles.primaryButton}>
          <SplitHoverText text="Open blank analyzer" /> <span>→</span>
        </Link>
      </section>

      <SiteFooter />
    </main>
  );
}
