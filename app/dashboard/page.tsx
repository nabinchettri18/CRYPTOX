"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function Dashboard() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState("aal1");
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        window.location.replace("/login");
        return;
      }
      setEmail(session.user.email || "");
      const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (error || !data.currentLevel) {
        window.location.replace("/login");
        return;
      }
      setLevel(data.currentLevel);
      if (data.currentLevel !== "aal2") {
        window.location.replace("/login");
        return;
      }
      setLoading(false);
    })();
  }, [supabase]);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <main className="shell">
      <header className="topbar">
        <Link className="brand" href="/">◈ CRYPTOX</Link>
        <button className="button secondary" onClick={logout}>Sign out</button>
      </header>
      <section className="hero">
        <span className="eyebrow">USER DASHBOARD</span>
        <h1>Welcome back.</h1>
        <p>{loading ? "Checking your secure session…" : email}</p>
        {!loading && <span className="status"><i /> Authenticator verified · {level.toUpperCase()}</span>}
      </section>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Your account</h2>
            <p>Secure access is enabled with authenticator verification.</p>
          </div>
        </div>
        <div className="empty">
          <div className="empty-icon">◈</div>
          <strong>CryptoX features are not live yet</strong>
          <p>Wallet balances, deposits, orders and P2P trading will appear after the backend is fully secured.</p>
        </div>
      </section>
    </main>
  );
}
