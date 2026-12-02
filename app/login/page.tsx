"use client";
import { useState } from "react";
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
  const supabase = createSupabaseBrowserClient();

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
      window.location.assign("/dashboard");
    } catch (err) { setError(getPublicAuthError(err, "Unable to verify your code. Please try again.")); }
    finally { setBusy(false); }
  }
  return <main className="auth-shell"><Link className="brand auth-brand" href="/"><span className="auth-brand-mark">₿</span><span>Crypto<span>X</span></span></Link><section className="auth-card">
    <span className="eyebrow">SECURE ACCOUNT ACCESS</span>
    {stage === "auth" ? <>
      <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      <p>{mode === "login" ? "Sign in with your password, then verify with your authenticator app." : "No email verification. Your authenticator app will verify your account."}</p>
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
