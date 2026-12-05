"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Conversation = { id:string; user_id:string; subject:string; category:string; status:string; created_at:string; updated_at:string; last_message_at:string };
type Message = { id:string; conversation_id:string; sender_id:string|null; sender_role:string; content:string; created_at:string };

export default function AdminSupportPage(){
  const router=useRouter();
  const supabase=useMemo(()=>createSupabaseBrowserClient(),[]);
  const [loading,setLoading]=useState(true);
  const [conversations,setConversations]=useState<Conversation[]>([]);
  const [selected,setSelected]=useState<string>("");
  const [messages,setMessages]=useState<Message[]>([]);
  const [draft,setDraft]=useState("");
  const [status,setStatus]=useState("open");
  const [error,setError]=useState("");
  const [adminId,setAdminId]=useState("");

  const loadConversations=useCallback(async()=>{
    const {data,error:readError}=await supabase.from("support_conversations").select("*").order("last_message_at",{ascending:false}).limit(100);
    if(readError){setError(readError.message);return}
    const rows=(data||[]) as Conversation[];
    setConversations(rows);
    setSelected(current=>current&&rows.some(row=>row.id===current)?current:(rows[0]?.id||""));
  },[supabase]);

  const loadMessages=useCallback(async(id:string)=>{
    if(!id){setMessages([]);return}
    const {data,error:readError}=await supabase.from("support_messages").select("*").eq("conversation_id",id).order("created_at",{ascending:true}).limit(300);
    if(readError){setError(readError.message);return}
    setMessages((data||[]) as Message[]);
  },[supabase]);

  useEffect(()=>{
    let alive=true;
    (async()=>{
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(!alive)return;
      if(authError||!user){router.replace("/admin/login");return}
      if(user.app_metadata?.role!=="admin"){router.replace("/admin/login");return}
      setAdminId(user.id);
      await loadConversations();
      if(alive)setLoading(false);
    })();
    return()=>{alive=false};
  },[loadConversations,router,supabase]);

  useEffect(()=>{if(selected)void loadMessages(selected)},[selected,loadMessages]);

  useEffect(()=>{
    const channel=supabase.channel("admin-support-inbox")
      .on("postgres_changes",{event:"*",schema:"public",table:"support_conversations"},()=>void loadConversations())
      .subscribe();
    return()=>{void supabase.removeChannel(channel)};
  },[loadConversations,supabase]);

  useEffect(()=>{
    if(!selected)return;
    const channel=supabase.channel("admin-support-"+selected)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"support_messages",filter:"conversation_id=eq."+selected},()=>void loadMessages(selected))
      .subscribe();
    return()=>{void supabase.removeChannel(channel)};
  },[selected,loadMessages,supabase]);

  const active=conversations.find(row=>row.id===selected);
  async function sendMessage(event:FormEvent){
    event.preventDefault();
    const content=draft.trim();
    if(!content||!selected||!adminId)return;
    setDraft("");
    const {error:sendError}=await supabase.from("support_messages").insert({conversation_id:selected,sender_id:adminId,sender_role:"admin",content});
    if(sendError){setError(sendError.message);setDraft(content);return}
    await loadMessages(selected);
  }
  async function updateStatus(next:string){
    if(!selected)return;
    const {error:updateError}=await supabase.from("support_conversations").update({status:next}).eq("id",selected);
    if(updateError)setError(updateError.message);else{setStatus(next);await loadConversations()}
  }
  useEffect(()=>{if(active)setStatus(active.status)},[active?.id,active?.status]);

  if(loading)return <main className="admin-loading">Loading support inbox…</main>;
  return <main className="admin-console admin-support-console">
    <aside className="admin-sidebar">
      <Link href="/" className="admin-brand"><span>₿</span><span className="admin-brand-name">CryptoX</span></Link>
      <div className="admin-nav-label">WORKSPACE</div>
      <nav aria-label="Admin navigation">
        <Link href="/admin" className="admin-support-back">← Admin dashboard</Link>
        <Link href="/admin/support" className="selected">▣ <span>Support Inbox</span></Link>
      </nav>
      <div className="admin-sidebar-foot"><div className="admin-session"><i className="admin-live-dot"/>Secure admin session</div><button onClick={async()=>{await supabase.auth.signOut();router.replace("/admin/login")}}>Sign out ↗</button></div>
    </aside>
    <section className="admin-workspace">
      <header className="admin-top"><div><small>CRYPTOX / ADMIN</small><strong>Support Inbox</strong></div><span className="admin-role"><i/>ADMINISTRATOR</span></header>
      <div className="admin-content">
        <div className="admin-title"><div><span className="admin-eyebrow">CUSTOMER CARE</span><h1>Live Support</h1><p>Reply to customer conversations in real time.</p></div><span className="admin-section-count">{conversations.length} CONVERSATIONS</span></div>
        {error&&<div className="admin-error" role="alert">{error}</div>}
        <div className="support-admin-layout">
          <section className="admin-table-card support-inbox-list">
            <div className="admin-table-heading"><div><span className="admin-card-kicker">INBOX</span><h2>Conversations</h2></div><button onClick={()=>void loadConversations()}>↻ Refresh</button></div>
            {conversations.length===0?<div className="admin-empty"><span>⌁</span><b>No support requests yet</b><small>New customer chats will appear here.</small></div>:conversations.map(row=><button key={row.id} className={"support-conversation-item "+(selected===row.id?"active":"")} onClick={()=>setSelected(row.id)}><span className="support-conversation-top"><b>{row.subject||"Support request"}</b><i className={"admin-status status-"+row.status}>{row.status}</i></span><small>{row.category.toUpperCase()} · {row.user_id.slice(0,8)}…</small><time>{new Date(row.last_message_at).toLocaleString("en-IN",{dateStyle:"short",timeStyle:"short"})}</time></button>)}
          </section>
          <section className="admin-table-card support-thread">
            {!active?<div className="admin-empty"><span>▣</span><b>Select a conversation</b><small>Choose a customer request from the inbox.</small></div>:<>
              <div className="support-thread-head"><div><span className="admin-card-kicker">{active.category.toUpperCase()} · CUSTOMER</span><h2>{active.subject}</h2><small>{active.user_id}</small></div><select aria-label="Conversation status" value={status} onChange={e=>void updateStatus(e.target.value)}><option value="open">Open</option><option value="waiting">Waiting</option><option value="closed">Closed</option></select></div>
              <div className="support-thread-messages">{messages.map(message=><div key={message.id} className={"support-message support-message-"+message.sender_role}><span>{message.sender_role==="customer"?"Customer":message.sender_role==="assistant"?"CryptoX AI":"Support agent"}</span><p>{message.content}</p><time>{new Date(message.created_at).toLocaleString("en-IN",{dateStyle:"short",timeStyle:"short"})}</time></div>)}</div>
              <form className="support-admin-reply" onSubmit={sendMessage}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={status==="closed"?"Reopen this conversation to reply":"Write a reply…"} disabled={status==="closed"}/><button className="admin-save" disabled={!draft.trim()||status==="closed"}>Send reply</button></form>
            </>}
          </section>
        </div>
      </div>
    </section>
  </main>;
}
