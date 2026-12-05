import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const faqKnowledge = [
  "INR deposits: Wallet > INR deposit. Enter the amount, pay using the configured UPI ID or QR, then submit the UTR and screenshot. Deposits remain pending until an administrator verifies them.",
  "USDT deposits: Wallet > USDT deposit. Select the exact network shown, send to the displayed address, then submit the transaction hash and screenshot. A wrong network can cause permanent loss.",
  "Pending deposits: CryptoX currently uses manual review. Never claim a payment has been verified or credited. Ask for the deposit request ID, UTR or transaction hash.",
  "P2P: Choose Buy or Sell, review the offer limits and payment method, and follow the order instructions. Never tell a user to mark payment complete before actually paying.",
  "Account security: CryptoX support will never ask for passwords, OTPs, recovery codes, seed phrases, or private keys.",
  "Orders: Customers can review available order records in the Orders tab. For a dispute, ask them to provide the order ID and genuine evidence."
].join("\n");

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return NextResponse.json({ error: "Support is temporarily unavailable." }, { status: 503 });

  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

  let body: { message?: string; category?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const message = String(body.message || "").trim().slice(0, 1200);
  const category = String(body.category || "general").slice(0, 32);
  if (!message) return NextResponse.json({ error: "Enter a message." }, { status: 400 });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const lower = message.toLowerCase();
    let answer = "I can help with CryptoX deposits, USDT networks, P2P orders and account security. Please share the relevant request or order ID. If this needs account-specific action, I can pass it to a human support agent.";
    if (/deposit|utr|transaction hash|pending|payment/.test(lower)) answer = "For deposits, submit the UTR (INR) or transaction hash (USDT) with your payment screenshot in Wallet. Deposits are manually reviewed; I cannot verify or credit a payment. If it remains pending, start a support conversation and include your deposit request ID and reference.";
    else if (/network|trc20|erc20|bep20/.test(lower)) answer = "Send USDT only on the exact network selected on the CryptoX deposit screen. A transfer on the wrong network may be unrecoverable. If you already sent it, share the transaction hash and selected network with support.";
    else if (/p2p|order|seller|buyer/.test(lower)) answer = "For a P2P issue, keep the order open, do not falsely mark payment as complete, and share the order ID plus genuine payment evidence. A support agent can review the case.";
    else if (/password|otp|seed|private key|security/.test(lower)) answer = "Never share your password, OTP, recovery code, seed phrase or private key. CryptoX support will never ask for them.";
    return NextResponse.json({ answer, mode: "faq_fallback" });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_SUPPORT_MODEL || "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 260,
        messages: [
          { role: "system", content: `You are CryptoX's customer-support assistant. Answer briefly, clearly and only using this verified product information:\n${faqKnowledge}\nRules: never claim to inspect a user's account, payment, blockchain transaction or order. Never promise a deposit credit, withdrawal, refund or trade release. Never request passwords, OTPs, seed phrases, private keys or recovery codes. For account-specific or unresolved cases, ask for a non-secret reference ID and tell the user a human agent can review it. Do not give investment advice or guarantee returns. If the question is outside CryptoX support, say so.` },
          { role: "user", content: `Category: ${category}\nQuestion: ${message}` }
        ]
      })
    });
    if (!response.ok) throw new Error("AI provider request failed");
    const data = await response.json();
    const answer = String(data.choices?.[0]?.message?.content || "").trim().slice(0, 3500);
    if (!answer) throw new Error("AI response was empty");
    return NextResponse.json({ answer, mode: "ai" });
  } catch {
    return NextResponse.json({ error: "The AI assistant is temporarily unavailable. Your message is still saved for a support agent." }, { status: 503 });
  }
}
