import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

export function middleware(_request: NextRequest) {
  // Session/role checks are handled client-side via useRequireAuth/useRequireDoctor.
  // Supabase browser-client sessions are persisted in browser storage and may not be
  // available to edge middleware as auth cookies in this setup.
  return NextResponse.next()
}

export const config = {
  matcher: [
    "/home/:path*",
    "/language/:path*",
    "/chat/:path*",
    "/report/:path*",
    "/bmi/:path*",
    "/health-tips/:path*",
    "/doctor/:path*",
  ],
}
