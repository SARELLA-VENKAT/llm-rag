"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import styles from "@/app/app-shell.module.css";

const WORKSPACE_LINKS = [
  { href: "/dashboard", label: "Overview", code: "01" },
  { href: "/analyze", label: "Check an idea", code: "02" },
  { href: "/reports", label: "Reports", code: "03" },
  { href: "/settings", label: "Settings", code: "04" },
  { href: "/", label: "Home", code: "00" },
  { href: "/approach", label: "Approach", code: "05" },
  { href: "/dimensions", label: "6 Lenses", code: "06" },
  { href: "/playbooks", label: "Playbooks", code: "07" },
];

export default function Navbar({ title = "Dashboard" }: Readonly<{ title?: string }>) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const initial = session?.user?.name?.[0] || session?.user?.email?.[0] || "V";

  return (
    <header className={styles.topbarWrap}>
      <div className={styles.topbar}>
        <div>
          <h1>{title}</h1>
          <span className={styles.topbarStatus}>Workspace</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className={styles.user}>
            <span className={styles.avatar}>{initial.toUpperCase()}</span>
            <span className={styles.userText}>
              <strong>{session?.user?.name || "LR Engine User"}</strong>
              <span>{session?.user?.email || "Signed in"}</span>
            </span>
          </div>

          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className={styles.topbarHamburger}
          >
            <span>{open ? "Close" : "Menu"}</span>
            <span className={styles.hbLines} aria-hidden="true">
              <span className={`${styles.hbBar} ${open ? styles.hbTopOpen : ""}`} />
              <span className={`${styles.hbBar} ${open ? styles.hbMidOpen : ""}`} />
              <span className={`${styles.hbBar} ${open ? styles.hbBotOpen : ""}`} />
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Workspace quick menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className={styles.topbarDrawer}
          >
            <div className={styles.topbarDrawerGrid}>
              {WORKSPACE_LINKS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`${styles.topbarDrawerLink} ${
                      active ? styles.topbarDrawerLinkActive : ""
                    }`}
                  >
                    <span>{item.code}</span>
                    <strong>{item.label}</strong>
                  </Link>
                );
              })}
            </div>
            <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                className={styles.signOut}
                style={{ padding: "0 14px", height: 36 }}
                onClick={() => signOut({ callbackUrl: "/login" })}
              >
                Sign out
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
