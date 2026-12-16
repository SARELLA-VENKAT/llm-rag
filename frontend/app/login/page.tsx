"use client";

import { getProviders, signIn } from "next-auth/react";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import styles from "@/app/app-shell.module.css";

function LoginForm() {
  const searchParams = useSearchParams();
  const rawCallback = searchParams?.get("callbackUrl") || "/dashboard";
  const callbackUrl = rawCallback.startsWith("/") ? rawCallback : "/dashboard";
  const authError = searchParams?.get("error");

  const [email, setEmail] = useState("developer@venture-engine.com");
  const [hasCredentials, setHasCredentials] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  useEffect(() => {
    getProviders()
      .then((prov) => {
        setHasCredentials(Boolean(prov?.credentials));
      })
      .catch(() => setHasCredentials(false));
  }, []);

  const handleGoogleSignIn = async () => {
    setLoadingGoogle(true);
    await signIn("google", { callbackUrl });
  };

  const handleDemoSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingDemo(true);
    await signIn("credentials", {
      email: email.trim() || "developer@venture-engine.com",
      password: "password123",
      callbackUrl,
    });
  };

  return (
    <main className={styles.login}>
      <section className={styles.loginCard}>
        <Link href="/" style={{ textDecoration: "none", display: "inline-block" }}>
          <div className={styles.loginMark}>L.</div>
        </Link>
        <h1>Welcome back.</h1>
        <p>Bring a rough idea. Leave with a clearer place to begin.</p>

        {authError && (
          <div className={styles.alertError} style={{ marginTop: 14 }}>
            Sign-in error ({authError}). Please try Google sign-in below.
          </div>
        )}

        <div className={styles.loginActions} style={{ marginTop: 18 }}>
          <button
            type="button"
            className={styles.demo}
            style={{ height: 48, borderRadius: 8, fontWeight: 750 }}
            onClick={handleGoogleSignIn}
            disabled={loadingGoogle || loadingDemo}
          >
            {loadingGoogle ? "Connecting Google..." : "Continue with Google →"}
          </button>
        </div>

        {hasCredentials && (
          <form onSubmit={handleDemoSignIn} style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid #e8e2d9", display: "grid", gap: 10 }}>
            <div className={styles.field}>
              <label htmlFor="dev-email">Dev Workspace Email (Local / Demo Only)</label>
              <input
                id="dev-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@venture-engine.com"
              />
            </div>
            <button
              type="submit"
              className={styles.google}
              style={{ height: 44, borderRadius: 8, fontWeight: 700 }}
              disabled={loadingDemo || loadingGoogle}
            >
              {loadingDemo ? "Opening workspace..." : "Continue with developer account"}
            </button>
          </form>
        )}

        <p style={{ marginTop: 18, fontSize: 11 }}>
          <Link href="/" style={{ color: "#716e67", textDecoration: "underline" }}>
            ← Back to LR Engine home
          </Link>
        </p>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className={styles.login}><section className={styles.loginCard}>Loading sign-in...</section></main>}>
      <LoginForm />
    </Suspense>
  );
}
