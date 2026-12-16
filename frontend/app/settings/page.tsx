"use client";

import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { api, ApiUsageItem } from "@/lib/api";
import styles from "@/app/app-shell.module.css";

export default function SettingsPage() {
  const { data: session, status } = useSession();
  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [llmProvider, setLlmProvider] = useState("openrouter");
  const [preferredModel, setPreferredModel] = useState("auto");
  const [usage, setUsage] = useState<ApiUsageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const token = session?.accessToken;
    if (status === "loading") return;
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const [me, usageData] = await Promise.all([api.getMe(token), api.getUsage(token)]);
        if (!active) return;
        setHasApiKey(me.has_api_key);
        setLlmProvider(me.preferred_llm || "openrouter");
        setPreferredModel(me.preferred_model || "auto");
        setUsage(usageData);
      } catch (err: unknown) {
        if (active) {
          setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed to load user settings." });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [session, status]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = session?.accessToken;
    if (!token) {
      setFeedback({ type: "error", text: "Authentication token is not ready." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const updated = await api.updateSettings(token, {
        api_key: apiKey.trim() ? apiKey.trim() : undefined,
        preferred_llm: llmProvider,
        preferred_model: preferredModel,
      });
      setHasApiKey(updated.has_api_key);
      setApiKey("");
      setFeedback({ type: "success", text: "Settings saved and API key encrypted with AES-256-GCM." });
    } catch (error: unknown) {
      setFeedback({ type: "error", text: error instanceof Error ? error.message : "Failed to save settings" });
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    const token = session?.accessToken;
    if (!token) return;
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await api.updateSettings(token, {
        api_key: "",
        preferred_llm: llmProvider,
        preferred_model: preferredModel,
      });
      setHasApiKey(updated.has_api_key);
      setFeedback({ type: "success", text: "Custom API key cleared; workspace will use server default key." });
    } catch (error: unknown) {
      setFeedback({ type: "error", text: error instanceof Error ? error.message : "Failed to clear API key" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <Navbar title="Settings & LLM Credentials" />

        <main className={styles.body} style={{ maxWidth: 880 }}>
          <section className={styles.formCard} style={{ background: "#f5ebe4" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18 }}>Private API Key Security</h2>
                <p style={{ margin: "6px 0 0", fontSize: 13, color: "#68645b" }}>
                  Keys are encrypted at rest with AES-256-GCM and decrypted only in memory during RAG synthesis.
                </p>
              </div>
              <span className={`${styles.badge} ${hasApiKey ? styles.badgeProceed : styles.badgeNeutral}`}>
                {hasApiKey ? "Custom Key Stored" : "Using Server Default"}
              </span>
            </div>
          </section>

          <form onSubmit={handleSaveSettings} className={styles.formCard}>
            <div className={styles.formHeader}>
              <div>
                <h2>Model &amp; Credential Preferences</h2>
                <p>These defaults automatically pre-fill the Feasibility Analyzer.</p>
              </div>
            </div>

            {feedback && (
              <div className={feedback.type === "success" ? styles.alertSuccess : styles.alertError}>
                {feedback.text}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="api-key-input">OpenRouter / Provider API Key</label>
              <input
                id="api-key-input"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={loading || saving}
                placeholder={hasApiKey ? "•••••••••••••••• (stored encrypted — enter new key to replace)" : "sk-or-v1-..."}
                style={{ fontFamily: '"Geist Mono", monospace' }}
              />
              <span style={{ fontSize: 11, color: "#716e67" }}>
                Leave blank to keep your existing key. OpenRouter keys unlock Claude, GPT-4o, Gemini, and free open models.
              </span>
            </div>

            <div className={styles.twoColGrid}>
              <div className={styles.field}>
                <label htmlFor="pref-provider">Default LLM Provider</label>
                <select
                  id="pref-provider"
                  value={llmProvider}
                  onChange={(e) => setLlmProvider(e.target.value)}
                  disabled={loading || saving}
                >
                  <option value="openrouter">OpenRouter (Recommended)</option>
                  <option value="claude">Anthropic Claude</option>
                  <option value="openai">OpenAI</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="groq">Groq</option>
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="pref-model">Default Model Preference</label>
                <select
                  id="pref-model"
                  value={preferredModel}
                  onChange={(e) => setPreferredModel(e.target.value)}
                  disabled={loading || saving}
                >
                  <option value="auto">Auto Select Best Model</option>
                  <option value="recursive/flint-v1.1:free">Recursive Flint v1.1 (Free)</option>
                  <option value="nvidia/nemotron-3.5-lightning:free">NVIDIA Nemotron 3.5 Lightning (Free)</option>
                  <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                  <option value="openai/gpt-4o">GPT-4o</option>
                  <option value="google/gemini-pro-1.5">Gemini 1.5 Pro</option>
                  <option value="meta-llama/llama-3.1-70b-instruct">Llama 3.1 70B</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              {hasApiKey ? (
                <button
                  type="button"
                  onClick={handleClearKey}
                  disabled={saving}
                  className={styles.buttonDanger}
                >
                  Remove Stored Key
                </button>
              ) : (
                <span />
              )}

              <button type="submit" disabled={loading || saving} className={styles.button}>
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>

          {/* API Usage History */}
          <section className={styles.formCard}>
            <div className={styles.formHeader}>
              <div>
                <h2>Recent API Usage</h2>
                <p>Token consumption recorded for your feasibility runs.</p>
              </div>
            </div>

            {loading ? (
              <div className={styles.alertInfo}>Loading usage history...</div>
            ) : usage.length === 0 ? (
              <div className={styles.alertInfo}>No usage records yet. Run an analysis to see token metrics here.</div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Endpoint</th>
                      <th>Tokens In</th>
                      <th>Tokens Out</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usage.map((u, idx) => (
                      <tr key={idx}>
                        <td><code>{u.endpoint}</code></td>
                        <td>{u.tokens_in}</td>
                        <td>{u.tokens_out}</td>
                        <td>{new Date(u.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
