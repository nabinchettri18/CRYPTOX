"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminResetPassword(){
 const router=useRouter();
 const [password,setPassword]=useState("");
 const [confirm,setConfirm]=useState("");
 const [busy,setBusy]=useState(false);
 const [checking,setChecking]=useState(true);
 const [valid,setValid]=useState(false);
 const [error,setError]=useState("");
 const [done,setDone]=useState(false);

 useEffect(()=>{
  let active=true;
  const supabase=createSupabaseBrowserClient();
  (async()=>{
   const url=new URL(window.location.href);
   const authError=url.searchParams.get("error_description")||url.searchParams.get("error");
   if(authError){if(active){setError("This reset link is invalid or expired. Request a new one.");setChecking(false);}return;}
   let exchangeError: string|undefined;
   const code=url.searchParams.get("code");
   const tokenHash=url.searchParams.get("token_hash");
   const type=url.searchParams.get("type");
   if(code){
    const {error}=await supabase.auth.exchangeCodeForSession(code);
    exchangeError=error?.message;
   }else if(tokenHash && type==="recovery"){
    const {error}=await supabase.auth.verifyOtp({token_hash:tokenHash,type:"recovery"});
    exchangeError=error?.message;
   }
   if(!active)return;
   const {data:{user},error:sessionError}=await supabase.auth.getUser();
   if(exchangeError||sessionError||!user){
    setError("Reset link is invalid or expired. Request a new one.");
    setChecking(false);
    return;
   }
   if(user.app_metadata?.role!=="admin"){
    await supabase.auth.signOut();
    setError("This account is not authorized for administrator access.");
    setChecking(false);
    return;
   }
   setValid(true);
   setChecking(false);
   // Remove one-time credentials from the visible address after successful exchange.
   window.history.replaceState({},document.title,url.pathname);
  })();
  return()=>{active=false;};
 },[]);

 async function submit(e:React.FormEvent){
  e.preventDefault();setError("");
  if(password.length<8){setError("Use at least 8 characters.");return;}
  if(password!==confirm){setError("Passwords do not match.");return;}
  setBusy(true);
  const supabase=createSupabaseBrowserClient();
  const {data:{user},error:sessionError}=await supabase.auth.getUser();
  if(sessionError||!user||user.app_metadata?.role!=="admin"){
   setError("Your recovery session is no longer valid. Request a new reset link.");
   setBusy(false);return;
  }
  const {error:updateError}=await supabase.auth.updateUser({password});
  if(updateError){setError(updateError.message);setBusy(false);return;}
  setDone(true);setBusy(false);
 }
 return <main className="admin-login-shell"><Link href="/" className="admin-brand"><span>₿</span> CryptoX</Link><section className="admin-login-card"><span className="admin-eyebrow">SECURE ACCOUNT RECOVERY</span><h1>Set new password</h1>{checking?<p>Verifying your secure reset link…</p>:done?<><p>Your password has been updated. Your admin role remains unchanged.</p><button onClick={()=>router.replace("/admin/login")}>Continue to admin sign in</button></>:<><p>Choose a new password for your administrator account.</p>{valid&&<form onSubmit={submit}><label>New password<input type="password" autoComplete="new-password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required placeholder="At least 8 characters"/></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)} required placeholder="Re-enter password"/></label><button disabled={busy}>{busy?"Updating…":"Update password"}</button></form>}{error&&<div className="admin-error">{error}</div>}</>}</section></main>;
}
