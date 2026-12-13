import { NextRequest, NextResponse } from "next/server";

const ADMIN_HOSTS = new Set(["admin69.cryptox.live"]);

export function middleware(request: NextRequest) {
  const hostname = (request.headers.get("host") || "").split(":")[0].toLowerCase();

  if (!ADMIN_HOSTS.has(hostname)) {
    return NextResponse.next();
  }

  const pathname = request.nextUrl.pathname;

  // Keep Next.js internals and API endpoints on their original paths.
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/api/") ||
    pathname === "/favicon.ico" ||
    pathname.startsWith("/admin")
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/admin" : `/admin${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
