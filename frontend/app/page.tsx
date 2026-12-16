import Link from "next/link";
import OpeningScreen from "@/components/OpeningScreen";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import HeroWorkbench from "@/components/HeroWorkbench";
import { MarqueeStrip, SplitHoverText } from "@/components/KineticPrimitives";
import styles from "./home.module.css";

const marqueeCapabilities = [
  { tag: "01", label: "Live market & competitor collection" },
  { tag: "02", label: "ChromaDB semantic vector retrieval" },
  { tag: "03", label: "Multi-LLM synthesis via OpenRouter" },
  { tag: "04", label: "Six structured feasibility dimensions" },
  { tag: "05", label: "Real-time SSE pipeline streaming" },
  { tag: "06", label: "AES-256-GCM encrypted API keys" },
  { tag: "07", label: "Exportable Markdown & JSON reports" },
];

const routeCards = [
  {
    code: "01 / ARCHITECTURE",
    title: "Our RAG Approach",
    desc: "See how LR Engine collects live market sources, indexes evidence in ChromaDB, and routes multi-LLM synthesis.",
    href: "/approach",
    tone: "peach",
  },
  {
    code: "02 / EVALUATION",
    title: "Six Feasibility Lenses",
    desc: "Inspect the exact scoring criteria for Market Fit, Customer Need, Competition, Unit Economics, Buildability, and Risks.",
    href: "/dimensions",
    tone: "lavender",
  },
  {
    code: "03 / TEMPLATES",
    title: "Startup Playbooks",
    desc: "Browse curated SaaS, HealthTech, Logistics, and FinTech starter briefs ready to launch in one click.",
    href: "/playbooks",
    tone: "mint",
  },
];

export default function Home() {
  return (
    <main className={styles.site}>
      <OpeningScreen />
      <SiteHeader />

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>
            <span className={styles.statusDot} /> Live RAG + Multi-LLM Validation Engine
          </p>
          <h1>
            Big ideas.<br />
            <em>Clear next steps.</em>
          </h1>
          <p className={styles.intro}>
            Get beyond the guesswork. LR Engine combines live market research, vector retrieval,
            and multi-LLM reasoning to surface what is promising, what is uncertain, and what to validate next.
          </p>
          <div className={styles.heroActions}>
            <Link href="/analyze" className={styles.primaryButton}>
              <SplitHoverText text="Open full analyzer" /> <span>→</span>
            </Link>
            <Link href="/dashboard" className={styles.textLink}>
              Go to workspace <span>↗</span>
            </Link>
            <Link href="/approach" className={styles.textLink}>
              Explore architecture <span>↗</span>
            </Link>
          </div>
          <div className={styles.heroFootnote}>
            <span className={styles.footnoteStar}>✳</span>
            <span>Evidence to explore — every claim grounded separately from estimates.</span>
          </div>
        </div>

        <HeroWorkbench />
      </section>

      <section className={styles.trustStrip} aria-label="Product capabilities">
        <MarqueeStrip items={marqueeCapabilities} />
      </section>

      <section className={styles.dimensions} style={{ paddingTop: 56, paddingBottom: 68 }}>
        <div className={styles.sectionIntro} style={{ marginBottom: 28 }}>
          <span className={styles.sectionLabel}>EXPLORE LR ENGINE</span>
          <h2>
            Dedicated pages,<br />
            <em>zero clutter.</em>
          </h2>
          <p>
            Jump straight to the workflow you need—from architecture and evaluation lenses to
            your private workspace and saved reports.
          </p>
        </div>

        <div className={styles.dimensionGrid}>
          {routeCards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              style={{ textDecoration: "none", color: "inherit" }}
              className={`${styles.dimension} ${styles[card.tone]}`}
            >
              <span className={styles.dimensionNumber}>{card.code}</span>
              <div>
                <h3>{card.title}</h3>
                <p style={{ maxWidth: "none" }}>{card.desc}</p>
              </div>
              <span className={styles.dimensionArrow}>Open page ↗</span>
            </Link>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
