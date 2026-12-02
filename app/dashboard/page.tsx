"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Section = "overview" | "markets" | "orders" | "wallet" | "security";

const sections: { id: Section; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "markets", label: "Markets", icon: "↗" },
  { id: "orders", label: "Orders", icon: "▤" },
  { id: "wallet", label: "Wallet", icon: "◇" },
  { id: "security", label: "Security", icon: "⌑" },
];

export default function Dashboard() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState("aal1");
  const [section, setSection] = useState<Section>("overview");
  const [notice, setNotice] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  async function verifySession(showRefresh = false) {
    if (showRefresh) setRefreshing(true);
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      window.location.replace("/login");
      return;
    }
    setEmail(session.user.email || "");
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !data.currentLevel || data.currentLevel !== "aal2") {
      window.location.replace("/login");
      return;
    }
    setLevel(data.currentLevel);
    setLoading(false);
    setRefreshing(false);
    window.location.replace("/");
    if (showRefresh) setNotice("Your secure session is up to date.");
  }

  useEffect(() => { void verifySession(); }, [supabase]);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  async function copyEmail() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setNotice("Email copied to clipboard.");
    } catch {
      setNotice("Clipboard access was unavailable.");
    }
  }

  const title = sections.find((item) => item.id === section)?.label ?? "Overview";

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="brand dashboard-brand" href="/">◈ CRYPTOX</Link>
        <div className="dashboard-nav-label">WORKSPACE</div>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          {sections.map((item) => (
            <button key={item.id} className={section === item.id ? "dashboard-nav-item active" : "dashboard-nav-item"} onClick={() => { setSection(item.id); setNotice(""); }}>
              <span className="dashboard-nav-icon">{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-security">
          <div className="security-icon">⌑</div>
          <strong>Security enabled</strong>
          <span>Authenticator verification required</span>
          <span className="status"><i /> Protected session</span>
        </div>
        <div className="dashboard-sidebar-bottom"><span>CRYPTOX</span><span>Foundation preview</span></div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb"><span>Workspace</span><span>/</span><strong>{title}</strong></div>
          <div className="dashboard-user-actions">
            <button className="icon-button" title="Refresh session" aria-label="Refresh session" onClick={() => void verifySession(true)} disabled={refreshing}>{refreshing ? "↻" : "⟳"}</button>
            <button className="account-chip" onClick={() => setSection("security")} title="View account security"><span className="avatar">{email ? email[0].toUpperCase() : "U"}</span><span className="account-chip-text">{email || "Account"}</span><span>⌄</span></button>
            <button className="button secondary signout-button" onClick={logout}>Sign out</button>
          </div>
        </header>

        <div className="dashboard-content">
          {notice && <div className="dashboard-notice" role="status"><span>✓</span>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss">×</button></div>}
          {loading ? <div className="dashboard-loading"><div className="loading-dot" /> Verifying secure account session…</div> : (
            <>
              {section === "overview" && <>
                <div className="dashboard-heading-row"><div><span className="eyebrow">ACCOUNT OVERVIEW</span><h1>Welcome back</h1><p>Here’s your CryptoX workspace at a glance.</p></div><span className="status"><i /> Demo environment</span></div>
                <div className="dashboard-stat-grid">
                  <article className="dashboard-stat-card"><span>Wallet balance</span><strong>—</strong><small>Not connected</small><div className="stat-card-symbol">◇</div></article>
                  <article className="dashboard-stat-card"><span>Open orders</span><strong>—</strong><small>Trading is not enabled</small><div className="stat-card-symbol">▤</div></article>
                  <article className="dashboard-stat-card"><span>24h portfolio change</span><strong>—</strong><small>No portfolio data</small><div className="stat-card-symbol">↗</div></article>
                </div>
                <div className="dashboard-two-column">
                  <article className="dashboard-panel">
                    <div className="dashboard-panel-header"><div><h2>Quick access</h2><p>Navigate to platform modules</p></div></div>
                    <div className="quick-access-grid">
                      <button onClick={() => setSection("markets")}><span className="quick-icon">↗</span><strong>Explore markets</strong><small>Browse marketplace module</small><span className="quick-arrow">→</span></button>
                      <button onClick={() => setSection("orders")}><span className="quick-icon">▤</span><strong>My orders</strong><small>Order history workspace</small><span className="quick-arrow">→</span></button>
                      <button onClick={() => setSection("wallet")}><span className="quick-icon">◇</span><strong>Wallet</strong><small>Wallet module status</small><span className="quick-arrow">→</span></button>
                      <button onClick={() => setSection("security")}><span className="quick-icon">⌑</span><strong>Account security</strong><small>Review login protection</small><span className="quick-arrow">→</span></button>
                    </div>
                  </article>
                  <article className="dashboard-panel account-panel">
                    <div className="dashboard-panel-header"><div><h2>Account</h2><p>Your signed-in profile</p></div><span className="status"><i /> Verified</span></div>
                    <div className="profile-row"><span className="avatar large">{email ? email[0].toUpperCase() : "U"}</span><div><strong>{email || "Authenticated user"}</strong><small>CryptoX member</small></div></div>
                    <div className="account-detail"><span>Authentication level</span><strong>{level.toUpperCase()}</strong></div>
                    <div className="account-detail"><span>Account email</span><button className="text-button" onClick={() => void copyEmail()}>Copy email</button></div>
                    <button className="button secondary account-security-button" onClick={() => setSection("security")}>Manage security <span>→</span></button>
                  </article>
                </div>
                <article className="dashboard-panel activity-panel"><div className="dashboard-panel-header"><div><h2>Recent activity</h2><p>Activity will populate once services are connected.</p></div></div><div className="activity-empty"><span>◈</span><strong>No activity yet</strong><p>Your account activity will appear here. No transactions are being processed in this preview.</p></div></article>
              </>}
              {section === "markets" && <ModuleView eyebrow="MARKETPLACE" heading="Markets" description="Explore the CryptoX marketplace interface." icon="↗" action="Marketplace data is unavailable in this preview. Verified offers will load after the secure backend is connected." onBack={() => setSection("overview")} />}
              {section === "orders" && <ModuleView eyebrow="TRADE ACTIVITY" heading="Orders" description="Track your orders and trade activity." icon="▤" action="Order creation and execution are not enabled. This module will show order history after backend integration." onBack={() => setSection("overview")} />}
              {section === "wallet" && <ModuleView eyebrow="ASSET MANAGEMENT" heading="Wallet" description="Your wallet and asset overview." icon="◇" action="Wallets, balances, deposits and withdrawals are not available in this prototype. No funds are held or processed." onBack={() => setSection("overview")} />}
              {section === "security" && <><div className="dashboard-heading-row"><div><span className="eyebrow">ACCOUNT PROTECTION</span><h1>Security</h1><p>Review your authentication and account session.</p></div><span className="status"><i /> Protected</span></div><article className="dashboard-panel security-details"><div className="security-detail-row"><span className="security-detail-icon">✓</span><div><strong>Authenticator verification</strong><p>Multi-factor authentication is enabled for this session.</p></div><span className="status"><i /> Active</span></div><div className="security-detail-row"><span className="security-detail-icon">⌑</span><div><strong>Session assurance</strong><p>Current assurance level is {level.toUpperCase()}.</p></div><span className="status"><i /> Verified</span></div><div className="security-detail-row"><span className="security-detail-icon">✉</span><div><strong>Email account</strong><p>{email || "No email available"}</p></div><button className="text-button" onClick={() => void copyEmail()}>Copy</button></div><div className="security-actions"><button className="button secondary" onClick={() => void verifySession(true)} disabled={refreshing}>{refreshing ? "Checking…" : "Recheck session"}</button><button className="button secondary" onClick={logout}>Sign out</button></div></article></>}
            </>
          )}
          <footer className="dashboard-footer"><span>CryptoX · Foundation preview</span><span>Prototype only · No live trading or payments</span></footer>
        </div>
      </section>
    </main>
  );
}

function ModuleView({ eyebrow, heading, description, icon, action, onBack }: { eyebrow: string; heading: string; description: string; icon: string; action: string; onBack: () => void }) {
  return <div className="module-view"><span className="eyebrow">{eyebrow}</span><h1>{heading}</h1><p>{description}</p><article className="dashboard-panel module-placeholder"><div className="module-icon">{icon}</div><h2>Coming soon</h2><p>{action}</p><span className="status warning"><i /> Preview only</span><button className="button secondary" onClick={onBack}>← Back to overview</button></article></div>;
}
