"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
export default function AdminLogin(){
 const router=useRouter();const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");const supabase=createSupabaseBrowserClient();const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error){setError("Invalid email or password.");setBusy(false);return;}if(data.user?.app_metadata?.role!=="admin"){await supabase.auth.signOut();setError("This account is not authorized for administrator access.");setBusy(false);return;}router.replace("/admin");}
 return <main className="admin-login-shell"><Link href="/" className="admin-brand"><span>₿</span> CryptoX</Link><section className="admin-login-card"><span className="admin-eyebrow">RESTRICTED ACCESS</span><h1>Admin sign in</h1><p>Sign in with an administrator account to manage the platform.</p><form onSubmit={submit}><label>Email address<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="admin@cryptox.com"/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Enter password"/></label><button disabled={busy}>{busy?"Signing in…":"Sign in to admin"}</button></form>{error&&<div className="admin-error">{error}</div>}</section></main>
}
