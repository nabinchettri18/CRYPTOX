import Link from "next/link";

export default function AdminLogin() {
  return (
    <main className="auth-shell">
      <Link className="brand" href="/">◈ CRYPTOX</Link>
      <section className="auth-card">
        <span className="eyebrow">RESTRICTED AREA</span>
        <h1>Admin console</h1>
        <p>
          Admin authentication and server-side role checks will be wired to
          Supabase before access is enabled.
        </p>
        <label>
          Email
          <input type="email" placeholder="admin@cryptox…" disabled />
        </label>
        <label>
          Password
          <input type="password" placeholder="••••••••" disabled />
        </label>
        <button className="button primary full" disabled>
          Admin sign in (disabled)
        </button>
        <small>Access is not enabled yet.</small>
      </section>
    </main>
  );
}
