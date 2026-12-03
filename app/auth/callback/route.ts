import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const providerError = requestUrl.searchParams.get("error");
  const redirectUrl = new URL("/", requestUrl.origin);

  if (providerError || !code) {
    const reason = providerError ? "oauth_provider_rejected" : "oauth_code_missing";
    return NextResponse.redirect(new URL(`/login?error=${reason}`, requestUrl.origin));
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.redirect(new URL("/login?error=auth_configuration_missing", requestUrl.origin));
  }

  const response = NextResponse.redirect(redirectUrl);
  response.headers.set("Cache-Control", "private, no-store");
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("[auth/callback] Supabase code exchange failed:", {
      code: error.code,
      name: error.name,
      message: error.message,
    });
    const reason = error.code === "flow_state_not_found"
      ? "oauth_flow_state_missing"
      : "oauth_code_exchange_failed";
    return NextResponse.redirect(new URL(`/login?error=${reason}`, requestUrl.origin));
  }

  return response;
}
