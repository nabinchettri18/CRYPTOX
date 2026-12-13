"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getPublicAuthError } from "@/lib/auth-errors";

declare global {
  interface Window {
    CryptoXNative?: { signInWithGoogle: () => void };
  }
}

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function handleNativeGoogleToken(event: Event) {
      const token = (event as CustomEvent<{ token?: string }>).detail?.token;
      if (!token) return;
      setBusy(true);
      setError("");
      try {
        const supabase = createSupabaseBrowserClient();
        const { error: tokenError } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token,
        });
        if (tokenError) throw tokenError;
        window.location.assign("/");
      } catch (err) {
        setError(getPublicAuthError(err, "Google sign-in could not be completed. Try again."));
        setBusy(false);
      }
    }

    function handleNativeGoogleError(event: Event) {
      const message = (event as CustomEvent<{ message?: string }>).detail?.message;
      setError(message || "Google sign-in failed. Try again.");
      setBusy(false);
    }

    window.addEventListener("cryptox-google-id-token", handleNativeGoogleToken);
    window.addEventListener("cryptox-google-auth-error", handleNativeGoogleError);
    return () => {
      window.removeEventListener("cryptox-google-id-token", handleNativeGoogleToken);
      window.removeEventListener("cryptox-google-auth-error", handleNativeGoogleError);
    };
  }, []);

  async function signInWithGoogle() {
    setBusy(true);
    setError("");
    try {
      if (window.CryptoXNative?.signInWithGoogle) {
        window.CryptoXNative.signInWithGoogle();
        return;
      }
      const supabase = createSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(getPublicAuthError(err, "Google sign-in could not be started. Check the Supabase configuration and try again."));
      setBusy(false);
    }
  }

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name.trim(), name: name.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setError("Account created. Check your email if confirmation is enabled, then sign in.");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
      window.location.assign("/");
    } catch (err) {
      setError(getPublicAuthError(err, "Unable to complete sign-in. Check the Supabase configuration and try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <Link className="brand auth-brand" href="/">
        <span className="auth-brand-mark">₿</span>
        <span>Crypto<span>X</span></span>
      </Link>
      <section className="auth-card">
        <span className="eyebrow">SECURE ACCOUNT ACCESS</span>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p>
          {mode === "login"
            ? "Sign in to access your CryptoX account."
            : "Create your CryptoX account with your name, email and password."}
        </p>

        <button type="button" className="google-signin-button" onClick={signInWithGoogle} disabled={busy}>
          <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 3.02 13.22l7.98 6.19C12.9 13.72 18.05 9.5 24 9.5Z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.65 5.93c4.46-4.12 7.12-10.2 7.12-17.58Z"/>
            <path fill="#FBBC05" d="M10.99 28.59A14.4 14.4 0 0 1 10.25 24c0-1.59.27-3.13.74-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.57 10.78l8.42-6.19Z"/>
            <path fill="#34A853" d="M24 48c6.47 0 11.91-2.13 15.87-5.87l-7.65-5.93c-2.12 1.43-4.84 2.28-8.22 2.28-5.95 0-11.1-4.22-13-9.91l-8.42 6.19C6.51 43.62 14.62 48 24 48Z"/>
          </svg>
          <span>{busy ? "Connecting…" : "Continue with Google"}</span>
        </button>
        <div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>

        <form onSubmit={submitAuth}>
          {mode === "signup" && (
            <label>
              Full name
              <input value={name} onChange={e => setName(e.target.value)} type="text" autoComplete="name" placeholder="Enter your full name" minLength={2} maxLength={80} required />
            </label>
          )}
          <label>
            Email address
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" required />
          </label>
          <label>
            Password
            <input value={password} onChange={e => setPassword(e.target.value)} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} placeholder="At least 8 characters" required />
          </label>
          <button className="button primary full" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <small>
          New to CryptoX? <Link className="text-button" href="/signup">Create account</Link>
        </small>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <small className="security-note">Use a strong, unique password and never share your sign-in details.</small>
      </section>
    </main>
  );
}
