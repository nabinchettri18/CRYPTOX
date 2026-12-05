"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Section = "Overview" | "Users" | "Deposits" | "P2P Orders" | "Merchant Offers" | "Payment Settings" | "Settings" | "Audit Log";
type Row = Record<string, unknown>;
type PaymentConfig = { enabled:boolean; upi_id:string; upi_name:string; minimum_amount:number|string; wallet_address:string; network:string };
const sections: {name:Section;icon:string;hint:string}[] = [
 {name:"Overview",icon:"◫",hint:"Platform summary"},{name:"Users",icon:"♙",hint:"Account records"},
 {name:"Deposits",icon:"⇧",hint:"Payment reviews"},{name:"P2P Orders",icon:"⇄",hint:"Trade activity"},
 {name:"Merchant Offers",icon:"▤",hint:"Marketplace listings"},{name:"Payment Settings",icon:"₿",hint:"Deposit methods"},
 {name:"Settings",icon:"⚙",hint:"Platform controls"},{name:"Audit Log",icon:"≡",hint:"Admin activity"}
];
const tables: Record<string,string> = {Users:"profiles",Deposits:"deposit_requests","P2P Orders":"p2p_orders","Merchant Offers":"p2p_ads","Audit Log":"admin_audit_logs"};
const fields: Record<string,string[]> = {
 Users:["display_name","id","status","created_at"],
 Deposits:["id","user_id","asset","amount","payment_method","network","payment_reference","proof_url","status","created_at"],
 "P2P Orders":["id","buyer_id","seller_id","asset","crypto_amount","fiat_amount","status","created_at"],
 "Merchant Offers":["id","owner_id","side","asset","fiat","price","min_amount","max_amount","status"],
 "Audit Log":["admin_id","action","target_type","target_id","created_at"]
};
const emptyPayment: {upi:PaymentConfig;usdt:PaymentConfig} = {
 upi:{enabled:false,upi_id:"",upi_name:"",minimum_amount:100,wallet_address:"",network:"BEP20"},
 usdt:{enabled:false,upi_id:"",upi_name:"",minimum_amount:1,wallet_address:"",network:"BEP20"}
};
function prettyDate(value:unknown){if(!value)return "—";const date=new Date(String(value));return Number.isNaN(date.getTime())?String(value):date.toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}
function shortId(value:unknown){const s=String(value??"");return s.length>18?s.slice(0,8)+"…"+s.slice(-5):s||"—"}
export default function AdminPage(){
 const router=useRouter();const supabase=useMemo(()=>createSupabaseBrowserClient(),[]);
 const [section,setSection]=useState<Section>("Overview"),[menuOpen,setMenuOpen]=useState(false),[loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[denied,setDenied]=useState(false),[error,setError]=useState(""),[data,setData]=useState<Record<string,Row[]>>({}),[counts,setCounts]=useState<Record<string,number>>({});
 const [payment,setPayment]=useState(emptyPayment),[saving,setSaving]=useState<"upi"|"usdt"|null>(null),[saved,setSaved]=useState(""),[adminEmail,setAdminEmail]=useState("");
 const load=useCallback(async(showRefresh=false)=>{
  if(showRefresh)setRefreshing(true);setError("");
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){router.replace("/admin/login");return}
  if(user.app_metadata?.role!=="admin"){setDenied(true);setLoading(false);setRefreshing(false);return}
  setAdminEmail(user.email||"");
  const {data:paymentRows,error:paymentError}=await supabase.from("deposit_payment_settings").select("*");
  if(paymentError)setError(paymentError.message);
  if(paymentRows){const next:{upi:PaymentConfig;usdt:PaymentConfig}={upi:{...emptyPayment.upi},usdt:{...emptyPayment.usdt}};for(const row of paymentRows){if(row.id==="upi")next.upi={...next.upi,...row};else if(row.id==="usdt")next.usdt={...next.usdt,...row};}setPayment(next)}
  const results=await Promise.all(Object.entries(tables).map(async([label,table])=>{
   const {data:rows,error:readError}=await supabase.from(table).select("*").order("created_at",{ascending:false}).limit(60);
   const {count}=await supabase.from(table).select("id",{count:"exact",head:true});
   let mapped=(rows||[]) as Row[];
   if(label==="Deposits")mapped=await Promise.all(mapped.map(async(row)=>{if(!row.screenshot_path)return row;const {data:proof}=await supabase.storage.from("deposit-proofs").createSignedUrl(String(row.screenshot_path),3600);return {...row,proof_url:proof?.signedUrl||""}}));
   return {label,rows:mapped,count:count||0,error:readError?.message};
  }));
  const nextData:Record<string,Row[]>={},nextCounts:Record<string,number>={};
  for(const result of results){nextData[result.label]=result.rows;nextCounts[result.label]=result.count;if(result.error)setError(prev=>prev?prev+" · "+result.error:result.error||"")}
  setData(nextData);setCounts(nextCounts);setLoading(false);setRefreshing(false);
 },[router,supabase]);
 useEffect(()=>{void load();},[load]);
 async function signOut(){await supabase.auth.signOut();router.replace("/admin/login")}
 async function savePayment(id:"upi"|"usdt"){
  setSaving(id);setSaved("");setError("");
  const user=(await supabase.auth.getUser()).data.user;
  const config=payment[id];
  const payload:Row=id==="upi"?{id,enabled:config.enabled,upi_id:config.upi_id.trim(),upi_name:config.upi_name.trim(),minimum_amount:Number(config.minimum_amount)||100,updated_by:user?.id}:{id,enabled:config.enabled,wallet_address:config.wallet_address.trim(),network:config.network,minimum_amount:Number(config.minimum_amount)||1,updated_by:user?.id};
  if(id==="upi"&&config.enabled&&(!payload.upi_id||!payload.upi_name)){setError("Add the UPI ID and account name before enabling UPI deposits.");setSaving(null);return}
  if(id==="usdt"&&config.enabled&&!payload.wallet_address){setError("Add the USDT receiving address before enabling deposits.");setSaving(null);return}
  const {error:saveError}=await supabase.from("deposit_payment_settings").upsert(payload);
  setSaving(null);if(saveError)setError(saveError.message);else setSaved(id==="upi"?"UPI payment settings saved.":"USDT payment settings saved.");
 }
 const updatePayment=<K extends keyof PaymentConfig>(id:"upi"|"usdt",key:K,value:PaymentConfig[K])=>setPayment(prev=>({...prev,[id]:{...prev[id],[key]:value}}));
 if(loading)return <main className="admin-loading"><span className="admin-loader"/>Loading CryptoX Admin…</main>;
 if(denied)return <main className="admin-loading"><section className="admin-denied"><span className="admin-eyebrow">ACCESS CONTROL</span><h1>Admin access required</h1><p>This account does not have the server-assigned administrator role.</p><button onClick={signOut}>Sign out</button></section></main>;
 const statItems=[{label:"Users",value:counts.Users||0,icon:"♙",detail:"Registered accounts"},{label:"Deposits",value:counts.Deposits||0,icon:"⇧",detail:"Payment requests"},{label:"P2P Orders",value:counts["P2P Orders"]||0,icon:"⇄",detail:"Trade records"},{label:"Merchant Offers",value:counts["Merchant Offers"]||0,icon:"▤",detail:"Marketplace ads"},{label:"Audit Log",value:counts["Audit Log"]||0,icon:"≡",detail:"Recorded actions"}];
 const pendingDeposits=(data.Deposits||[]).filter(row=>row.status==="pending").length;
 return <main className="admin-console">
  {menuOpen&&<button className="admin-drawer-backdrop" aria-label="Close navigation" onClick={()=>setMenuOpen(false)}/>}
  <aside className={"admin-sidebar"+(menuOpen?" mobile-open":"")}>
   <button className="admin-drawer-close" aria-label="Close menu" onClick={()=>setMenuOpen(false)}>×</button>
   <Link href="/" className="admin-brand"><span>₿</span><span className="admin-brand-name">CryptoX</span></Link>
   <div className="admin-nav-label">WORKSPACE</div>
   <nav aria-label="Admin navigation">{sections.map(item=><button key={item.name} onClick={()=>{setSection(item.name);setSaved("");setMenuOpen(false)}} className={section===item.name?"selected":""} aria-current={section===item.name?"page":undefined}><b>{item.icon}</b><span>{item.name}</span>{item.name==="Deposits"&&pendingDeposits>0&&<em>{pendingDeposits}</em>}</button>)}<Link href="/admin/support" className="admin-support-nav"><b>▣</b><span>Support Inbox</span></Link></nav>
   <div className="admin-sidebar-foot"><div className="admin-session"><i className="admin-live-dot"/>Secure admin session</div><span className="admin-email">{adminEmail}</span><button onClick={signOut}>Sign out <span>↗</span></button></div>
  </aside>
  <section className="admin-workspace">
   <header className="admin-top"><button className="admin-menu-trigger" aria-label="Open navigation menu" aria-expanded={menuOpen} onClick={()=>setMenuOpen(true)}><span/><span/><span/></button><div><small>CRYPTOX / ADMIN</small><strong>{section}</strong></div><div className="admin-top-actions"><span className="admin-role"><i/>ADMINISTRATOR</span><button className="admin-refresh" onClick={()=>void load(true)} disabled={refreshing}>{refreshing?"Refreshing…":"↻ Refresh"}</button></div></header>
   <div className="admin-content">
    <div className="admin-title"><div><span className="admin-eyebrow">CONTROL CENTER</span><h1>{section==="Overview"?"Platform overview":section}</h1><p>{section==="Overview"?"Monitor accounts, deposits and exchange activity.":sections.find(item=>item.name===section)?.hint+" across your CryptoX platform."}</p></div>{section!=="Overview"&&<span className="admin-section-count">{section==="Payment Settings"?"LIVE CONFIGURATION":(counts[section]??0)+" RECORDS"}</span>}</div>
    {error&&<div className="admin-error" role="alert"><b>Could not complete the request</b><span>{error}</span></div>}
    {section==="Overview"&&<>
     <div className="admin-welcome"><div><span className="admin-eyebrow">SYSTEM STATUS</span><h2>Good to see you, Admin.</h2><p>Your CryptoX operations at a glance.</p></div><div className="admin-welcome-mark">₿</div></div>
     <div className="admin-stat-grid">{statItems.map(item=><button className="admin-stat" key={item.label} onClick={()=>setSection(item.label as Section)}><span className="admin-stat-top"><i>{item.icon}</i>{item.label}<b>↗</b></span><strong>{item.value.toLocaleString("en-IN")}</strong><small>{item.detail}</small></button>)}</div>
     <div className="admin-overview-grid"><section className="admin-table-card"><div className="admin-table-heading"><div><span className="admin-card-kicker">PAYMENT ACTIVITY</span><h2>Recent deposits</h2></div><button onClick={()=>setSection("Deposits")}>View all ↗</button></div><div className="admin-mini-metric"><strong>{pendingDeposits}</strong><span>Pending review</span></div><DataTable rows={(data.Deposits||[]).slice(0,5)} cols={["asset","amount","payment_method","status","created_at"]}/></section><section className="admin-table-card"><div className="admin-table-heading"><div><span className="admin-card-kicker">ACCOUNT ACTIVITY</span><h2>Recently joined users</h2></div><button onClick={()=>setSection("Users")}>View all ↗</button></div><DataTable rows={(data.Users||[]).slice(0,6)} cols={["display_name","status","created_at"]}/></section></div>
     <div className="admin-safe-note"><b>Financial safety</b><span>Deposit requests remain pending until the payment is independently verified. A screenshot alone does not trigger a wallet credit.</span></div>
    </>}
    {section==="Payment Settings"&&<><div className="admin-payment-intro"><b>Deposit methods</b><span>Update the payment details customers see in their wallet. Changes are saved immediately and do not require a redeployment.</span></div><div className="admin-payment-grid">
     <section className="admin-table-card admin-payment-card"><div className="admin-payment-card-head"><div className="admin-method-icon">₹</div><div><span className="admin-card-kicker">FIAT DEPOSITS</span><h2>UPI · INR</h2></div><label className="admin-switch"><input type="checkbox" checked={payment.upi.enabled} onChange={e=>updatePayment("upi","enabled",e.target.checked)}/><span/></label></div><label>UPI ID<input value={payment.upi.upi_id} onChange={e=>updatePayment("upi","upi_id",e.target.value)} placeholder="yourname@bank" autoComplete="off"/></label><label>Account / merchant name<input value={payment.upi.upi_name} onChange={e=>updatePayment("upi","upi_name",e.target.value)} placeholder="Name shown to customers"/></label><label>Minimum deposit (INR)<input type="number" min="1" value={payment.upi.minimum_amount} onChange={e=>updatePayment("upi","minimum_amount",e.target.value)}/></label><div className="admin-payment-foot"><span>{payment.upi.enabled?"UPI deposits enabled":"UPI deposits disabled"}</span><button className="admin-save" disabled={saving!==null} onClick={()=>void savePayment("upi")}>{saving==="upi"?"Saving…":"Save UPI settings"}</button></div></section>
     <section className="admin-table-card admin-payment-card"><div className="admin-payment-card-head"><div className="admin-method-icon crypto">₮</div><div><span className="admin-card-kicker">CRYPTO DEPOSITS</span><h2>USDT wallet</h2></div><label className="admin-switch"><input type="checkbox" checked={payment.usdt.enabled} onChange={e=>updatePayment("usdt","enabled",e.target.checked)}/><span/></label></div><label>Receiving wallet address<textarea value={payment.usdt.wallet_address} onChange={e=>updatePayment("usdt","wallet_address",e.target.value)} placeholder="Paste your exchange or wallet deposit address" autoComplete="off"/></label><label>Network<select value={payment.usdt.network} onChange={e=>updatePayment("usdt","network",e.target.value)}><option value="BEP20">BNB Smart Chain (BEP20)</option><option value="TRC20">Tron (TRC20)</option><option value="ERC20">Ethereum (ERC20)</option></select></label><label>Minimum deposit (USDT)<input type="number" min="0.01" step="any" value={payment.usdt.minimum_amount} onChange={e=>updatePayment("usdt","minimum_amount",e.target.value)}/></label><div className="admin-payment-foot"><span>{payment.usdt.enabled?"USDT deposits enabled":"USDT deposits disabled"}</span><button className="admin-save" disabled={saving!==null} onClick={()=>void savePayment("usdt")}>{saving==="usdt"?"Saving…":"Save USDT settings"}</button></div></section>
    </div>{saved&&<div className="admin-saved" role="status">✓ {saved}</div>}<div className="admin-safe-note"><b>Before enabling deposits</b><span>Verify the receiving UPI ID or wallet address, test the QR/address, and confirm the selected blockchain network. Gateway API secrets must never be entered here or exposed in the browser.</span></div></>}
    {section==="Deposits"&&<section className="admin-table-card full-table"><div className="admin-table-heading"><div><span className="admin-card-kicker">PAYMENT OPERATIONS</span><h2>Deposit requests</h2></div><span>{pendingDeposits} pending</span></div><DataTable rows={data.Deposits||[]} cols={fields.Deposits}/></section>}
    {section!=="Overview"&&section!=="Payment Settings"&&section!=="Deposits"&&section!=="Settings"&&<section className="admin-table-card full-table"><div className="admin-table-heading"><div><span className="admin-card-kicker">PLATFORM RECORDS</span><h2>{section}</h2></div><span>{counts[section]??0} total records</span></div><DataTable rows={data[section]||[]} cols={fields[section]||[]}/></section>}
    {section==="Settings"&&<section className="admin-table-card full-table"><span className="admin-card-kicker">CONFIGURATION</span><h2>Platform settings</h2><div className="admin-empty">No additional platform-wide settings have been configured.</div></section>}
    <footer className="admin-footer"><span>CryptoX Admin Control Center</span><span>Protected workspace · {adminEmail}</span></footer>
   </div>
  </section>
 </main>;
}
function DataTable({rows,cols}:{rows:Row[];cols:string[]}){
 if(!rows.length)return <div className="admin-empty"><span>⌁</span><b>No records yet</b><small>New platform activity will appear here.</small></div>;
 const label=(key:string)=>key.split("_").map(part=>part.charAt(0).toUpperCase()+part.slice(1)).join(" ");
 return <div className="admin-table-wrap"><table><thead><tr>{cols.map(c=><th key={c}>{label(c)}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={String(row.id??i)}>{cols.map(c=><td key={c}>{c==="proof_url"&&row[c]?<a className="admin-proof-link" href={String(row[c])} target="_blank" rel="noreferrer">View proof ↗</a>:c==="created_at"?prettyDate(row[c]):c==="id"||c.endsWith("_id")?shortId(row[c]):c==="status"?<span className={"admin-status status-"+String(row[c]||"unknown").toLowerCase()}>{String(row[c]||"unknown")}</span>:row[c]===null||row[c]===undefined||row[c]===""?"—":String(row[c]).length>42?String(row[c]).slice(0,39)+"…":String(row[c])}</td>)}</tr>)}</tbody></table></div>;
}
