import Link from "next/link";
import styles from "@/app/home.module.css";

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <Link href="/" className={styles.wordmark}>
        <span className={styles.logo}>L.</span>
        <span>LR engine</span>
      </Link>
      <p>Thoughtful first steps for ambitious ideas.</p>
      <div className={styles.footerLinks}>
        <Link href="/">Home</Link>
        <Link href="/approach">Approach</Link>
        <Link href="/dimensions">6 Lenses</Link>
        <Link href="/playbooks">Playbooks</Link>
        <Link href="/analyze">Analyze</Link>
        <Link href="/dashboard">Workspace</Link>
        <Link href="/reports">Reports</Link>
        <Link href="/settings">Settings</Link>
      </div>
      <small className={styles.disclaimer}>
        © 2026 LR Engine · Website by Venkat · AI-generated research is a starting point, not business or financial advice.
      </small>
    </footer>
  );
}
