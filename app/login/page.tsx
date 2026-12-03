"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getPublicAuthError } from "@/lib/auth-errors";

type Stage = "auth" | "enroll" | "challenge";
export default function LoginPage() {
  const [mode, setMode] = useState<"login"|"signup">("login");
  const [stage, setStage] = useState<Stage>("auth");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("oauth") !== "success") return;
    window.history.replaceState({}, "", "/login");
    let active = true;
    setBusy(true);
    (async () => {
      const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
      if (factorsError) throw factorsError;
      const verified = factors.totp.find((factor) => factor.status === "verified");
      if (verified) {
        const { data, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: verified.id });
        if (challengeError) throw challengeError;
        if (active) { setFactorId(verified.id); setChallengeId(data.id); setStage("challenge"); }
      } else {
        const { data, error: enrollError } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "CryptoX Authenticator" });
        if (enrollError) throw enrollError;
        if (active) { setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret); setStage("enroll"); }
      }
    })().catch((err) => {
      if (active) setError(getPublicAuthError(err, "Google sign-in succeeded, but security verification could not start."));
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [supabase]);

  async function signInWithGoogle() {
    setBusy(true);
    setError("");
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(getPublicAuthError(err, "Google sign-in could not be started. Please try again."));
      setBusy(false);
    }
  }

  async function startEnrollment() {
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "CryptoX Authenticator" });
    if (enrollError) throw enrollError;
    setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret); setStage("enroll");
  }
  async function beginChallenge(id: string) {
    const { data, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: id });
    if (challengeError) throw challengeError;
    setFactorId(id); setChallengeId(data.id); setStage("challenge");
  }
  async function submitAuth(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name.trim(), name: name.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) throw new Error("signup_confirmation_required");
        await startEnrollment();
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
        if (factorsError) throw factorsError;
        const verified = factors.totp.find(f => f.status === "verified");
        if (verified) await beginChallenge(verified.id); else await startEnrollment();
      }
    } catch (err) { setError(getPublicAuthError(err, "Unable to complete sign-in. Please try again.")); }
    finally { setBusy(false); }
  }
  async function verifyCode(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      let cid = challengeId;
      if (stage === "enroll") {
        const { data, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
        if (challengeError) throw challengeError;
        cid = data.id;
      }
      const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: cid, code: code.replace(/\\s/g, "") });
      if (verifyError) throw verifyError;
      window.location.assign("/");
    } catch (err) { setError(getPublicAuthError(err, "Unable to verify your code. Please try again.")); }
    finally { setBusy(false); }
  }
  return <main className="auth-shell"><Link className="brand auth-brand" href="/"><span className="auth-brand-mark">₿</span><span>Crypto<span>X</span></span></Link><section className="auth-card">
    <span className="eyebrow">SECURE ACCOUNT ACCESS</span>
    {stage === "auth" ? <>
      <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      <p>{mode === "login" ? "Sign in with your password, then verify with your authenticator app." : "No email verification. Your authenticator app will verify your account."}</p>
      <button type="button" className="google-signin-button" onClick={signInWithGoogle} disabled={busy}>
        <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 3.02 13.22l7.98 6.19C12.9 13.72 18.05 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.65 5.93c4.46-4.12 7.12-10.2 7.12-17.58Z"/><path fill="#FBBC05" d="M10.99 28.59A14.4 14.4 0 0 1 10.25 24c0-1.59.27-3.13.74-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.57 10.78l8.42-6.19Z"/><path fill="#34A853" d="M24 48c6.47 0 11.91-2.13 15.87-5.87l-7.65-5.93c-2.12 1.43-4.84 2.28-8.22 2.28-5.95 0-11.1-4.22-13-9.91l-8.42 6.19C6.51 43.62 14.62 48 24 48Z"/></svg>
        <span>{busy ? "Connecting…" : "Continue with Google"}</span>
      </button>
      <div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>
      <form onSubmit={submitAuth}>
        {mode === "signup" && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} type="text" autoComplete="name" placeholder="Enter your full name" minLength={2} maxLength={80} required/></label>}
        <label>Email address<input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" required/></label>
        <label>Password<input value={password} onChange={e=>setPassword(e.target.value)} type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength={8} placeholder="At least 8 characters" required/></label>
        <button className="button primary full" disabled={busy}>{busy?"Please wait…":mode==="login"?"Continue":"Create account"}</button>
      </form>
      <small>{mode==="login"?"New to CryptoX? ":"Already registered? "}<button className="text-button" onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");}}>{mode==="login"?"Create account":"Sign in"}</button></small>
    </> : stage === "enroll" ? <>
      <h1>Set up authenticator</h1><p>Scan this QR code with Google Authenticator, then enter the current 6-digit code to activate your account.</p>
      {qr && <div className="qr-wrap"><img alt="Authenticator setup QR" src={qr.startsWith("data:")?qr:"data:image/svg+xml;utf8,"+encodeURIComponent(qr)}/></div>}
      <label>Manual setup key <code className="secret">{secret}</code></label>
      <form onSubmit={verifyCode}><label>6-digit code<input value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" required/></label><button className="button primary full" disabled={busy}>{busy?"Verifying…":"Verify & secure account"}</button></form>
    </> : <>
      <h1>Authenticator check</h1><p>Enter the 6-digit code from Google Authenticator.</p><form onSubmit={verifyCode}><label>Authentication code<input value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" required/></label><button className="button primary full" disabled={busy}>{busy?"Checking…":"Verify & sign in"}</button></form>
    </>}
    {error && <p className="auth-error" role="alert">{error}</p>}
    <small className="security-note">Codes refresh about every 30 seconds. Never share your setup key or code.</small>
  </section></main>;
}
