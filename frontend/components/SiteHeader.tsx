"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSession, signOut } from "next-auth/react";
import { SplitHoverText } from "./KineticPrimitives";
import styles from "./SiteHeader.module.css";

const PRIMARY_LINKS = [
  { href: "/", label: "Home", code: "00", desc: "Interactive idea workbench & live entry" },
  { href: "/approach", label: "Approach", code: "01", desc: "Dynamic scraping, ChromaDB RAG & multi-LLM" },
  { href: "/dimensions", label: "6 Lenses", code: "02", desc: "Market, customer, moat, economics, tech & risk" },
  { href: "/playbooks", label: "Playbooks", code: "03", desc: "Starter startup templates ready to test" },
  { href: "/dashboard", label: "Workspace", code: "04", desc: "KPI overview, launcher & recent runs" },
  { href: "/reports", label: "Reports", code: "05", desc: "Saved feasibility assessments & exports" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header data-site-chrome="true" className={styles.headerShell}>
        <nav aria-label="Primary" className={styles.navOuter}>
          <div className={styles.navInner}>
            <div className={styles.topRow}>
              <Link href="/" className={styles.brandLink} aria-label="LR Engine home">
                <span className={styles.brandMark}>L.</span>
                <span>LR Engine</span>
              </Link>

              <ul className={styles.desktopLinks}>
                {PRIMARY_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`${styles.navItemLink} ${
                        isActive(item.href) ? styles.navItemActive : ""
                      }`}
                    >
                      <SplitHoverText text={item.label} />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className={styles.rightActions}>
                <Link href="/analyze" className={styles.ctaPill}>
                  <SplitHoverText text="Analyze" /> <span>↗</span>
                </Link>

                <button
                  type="button"
                  aria-expanded={menuOpen}
                  aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className={styles.menuToggle}
                >
                  <span>{menuOpen ? "Close" : "Menu"}</span>
                  <span className={styles.hamburgerBox} aria-hidden="true">
                    <span className={`${styles.bar} ${menuOpen ? styles.barTopOpen : ""}`} />
                    <span className={`${styles.bar} ${menuOpen ? styles.barMidOpen : ""}`} />
                    <span className={`${styles.bar} ${menuOpen ? styles.barBotOpen : ""}`} />
                  </span>
                </button>
              </div>
            </div>

            {/* Slim live marquee bar inside the floating capsule (from frontend_design) */}
            <div className={styles.tickerStrip}>
              <div data-marqy="" data-direction="left" data-pause-on-hover="true">
                <div data-marqy-inner="">
                  {[0, 1].map((dup) => (
                    <div
                      key={dup}
                      data-marqy-content=""
                      aria-hidden={dup === 1}
                      style={{ animationDuration: "24s" }}
                    >
                      <div data-marqy-item="" style={{ padding: "0 20px", whiteSpace: "nowrap" }}>
                        LR ENGINE · LIVE MARKET COLLECTION + CHROMADB RAG · 6 FEASIBILITY LENSES · MULTI-LLM OPENROUTER ROUTING · REAL-TIME SSE STREAM
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Expandable Morphing Blur Hamburger Drawer */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className={styles.drawer}
              >
                <div className={styles.drawerGrid}>
                  {PRIMARY_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`${styles.drawerCard} ${
                        isActive(item.href) ? styles.drawerCardActive : ""
                      }`}
                    >
                      <span className={styles.drawerCode}>{item.code} / PAGE</span>
                      <span className={styles.drawerTitle}>{item.label}</span>
                      <span className={styles.drawerDesc}>{item.desc}</span>
                    </Link>
                  ))}
                </div>

                <div className={styles.drawerFoot}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Link
                      href="/analyze"
                      onClick={() => setMenuOpen(false)}
                      className={styles.ctaPill}
                    >
                      Launch Feasibility Analyzer →
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setMenuOpen(false)}
                      className={styles.menuToggle}
                      style={{ textDecoration: "none" }}
                    >
                      Settings &amp; API Keys
                    </Link>
                  </div>

                  <div>
                    {session?.user ? (
                      <button
                        type="button"
                        onClick={() => signOut({ callbackUrl: "/login" })}
                        className={styles.menuToggle}
                      >
                        Sign out ({session.user.email})
                      </button>
                    ) : (
                      <Link
                        href="/login"
                        onClick={() => setMenuOpen(false)}
                        className={styles.menuToggle}
                        style={{ textDecoration: "none" }}
                      >
                        Sign in →
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </header>
      <div className={styles.headerSpacer} aria-hidden="true" />
    </>
  );
}
