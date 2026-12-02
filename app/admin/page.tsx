"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Section = "Overview" | "Users" | "Deposits" | "P2P Orders" | "Merchant Offers" | "Settings" | "Audit Log";
type Row = Record<string, unknown>;
const sections: Section[] = ["Overview","Users","Deposits","P2P Orders","Merchant Offers","Settings","Audit Log"];
const tables: Record<string,string> = {Users:"profiles",Deposits:"deposit_requests","P2P Orders":"p2p_orders","Merchant Offers":"p2p_ads","Audit Log":"admin_audit_logs"};
const fields: Record<string,string[]> = {
  Users:["id","display_name","status","created_at"],
  Deposits:["id","user_id","asset","amount","payment_reference","status","created_at"],
  "P2P Orders":["id","buyer_id","seller_id","asset","crypto_amount","fiat_amount","status","created_at"],
  "Merchant Offers":["id","owner_id","side","asset","fiat","price","min_amount","max_amount","status"],
  "Audit Log":["id","admin_id","action","target_type","target_id","created_at"]
};
export default function AdminPage(){
 const router=useRouter(); const supabase=useMemo(()=>createSupabaseBrowserClient(),[]);
 const [section,setSection]=useState<Section>("Overview"); const [loading,setLoading]=useState(true); const [denied,setDenied]=useState(false); const [error,setError]=useState(""); const [data,setData]=useState<Record<string,Row[]>>({}); const [counts,setCounts]=useState<Record<string,number>>({});
 useEffect(()=>{let alive=true;(async()=>{const {data:{user},error:authError}=await supabase.auth.getUser();if(!alive)return;if(authError||!user){router.replace("/admin/login");return;}if(user.app_metadata?.role!=="admin"){setDenied(true);setLoading(false);return;}
 const keys=Object.entries(tables);const results=await Promise.all(keys.map(async([label,table])=>{const {data,error}=await supabase.from(table).select("*").order("created_at",{ascending:false}).limit(50);const {count}=await supabase.from(table).select("id",{count:"exact",head:true});return {label,rows:(data||[]) as Row[],error:error?.message,count:count||0};}));
 if(!alive)return;const next:Record<string,Row[]>={};const nums:Record<string,number>={};for(const r of results){next[r.label]=r.rows;nums[r.label]=r.count;if(r.error)setError(r.error);}setData(next);setCounts(nums);setLoading(false);})();return()=>{alive=false}},[router,supabase]);
 const money=(v:unknown)=>typeof v==="number"||typeof v==="string"?String(v):"—";
 async function signOut(){await supabase.auth.signOut();router.replace("/admin/login");}
 if(loading)return <main className="admin-loading">Loading admin console…</main>;
 if(denied)return <main className="admin-loading"><section className="admin-denied"><h1>Admin access required</h1><p>This account does not have the server-assigned administrator role.</p><button onClick={signOut}>Sign out</button></section></main>;
 return <main className="admin-console"><aside className="admin-sidebar"><Link href="/" className="admin-brand"><span>₿</span> CryptoX</Link><small className="admin-nav-label">MANAGEMENT</small><nav>{sections.map((s,i)=><button key={s} onClick={()=>setSection(s)} className={section===s?"selected":""}><b>{["◫","♙","⇧","⇄","▤","⚙","≡"][i]}</b>{s}</button>)}</nav><div className="admin-sidebar-foot"><span className="admin-live-dot"/> Secure admin session<button onClick={signOut}>Sign out</button></div></aside><section className="admin-workspace"><header className="admin-top"><div><small>CRYPTOX / ADMIN</small><strong>{section}</strong></div><span className="admin-role">ADMINISTRATOR</span></header><div className="admin-content"><div className="admin-title"><div><span className="admin-eyebrow">CONTROL CENTER</span><h1>{section==="Overview"?"Platform overview":section}</h1><p>Operational data from the CryptoX platform.</p></div><button className="admin-refresh" onClick={()=>location.reload()}>↻ Refresh</button></div>{error&&<div className="admin-error">{error}</div>}
 {section==="Overview"?<><div className="admin-stat-grid">{["Users","Deposits","P2P Orders","Merchant Offers","Audit Log"].map((k,i)=><button className="admin-stat" key={k} onClick={()=>setSection(k as Section)}><span>{k}</span><strong>{counts[k]??0}</strong><small>Records</small></button>)}</div><div className="admin-columns"><section className="admin-table-card"><h2>Recent deposits</h2><DataTable rows={(data.Deposits||[]).slice(0,6)} cols={fields.Deposits.slice(0,5)}/></section><section className="admin-table-card"><h2>Recent users</h2><DataTable rows={(data.Users||[]).slice(0,6)} cols={fields.Users}/></section></div><div className="admin-safe-note">Financial controls are not enabled. This console currently provides secure, read-only operational visibility.</div></>:section==="Settings"?<section className="admin-table-card full-table"><div className="admin-table-heading"><h2>Platform settings</h2></div><div className="admin-empty">No editable platform settings are configured. Financial controls remain disabled.</div></section>:<section className="admin-table-card full-table"><div className="admin-table-heading"><h2>{section}</h2><span>{counts[section]??0} total</span></div><DataTable rows={data[section]||[]} cols={fields[section]||[]}/></section>}</div></section></main>;
}
function DataTable({rows,cols}:{rows:Row[];cols:string[]}){if(!rows.length)return <div className="admin-empty">No records found.</div>;return <div className="admin-table-wrap"><table><thead><tr>{cols.map(c=><th key={c}>{c.replaceAll("_"," ")}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={String(r.id??i)}>{cols.map(c=><td key={c}>{r[c]===null||r[c]===undefined?"—":String(r[c]).length>30?String(r[c]).slice(0,27)+"…":String(r[c])}</td>)}</tr>)}</tbody></table></div>}
