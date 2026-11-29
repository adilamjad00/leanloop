import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Local development has no working auth provider configured, so the gated
// routes are open unless the app is built for production.
const AUTH_DISABLED = process.env.NODE_ENV !== "production";

const SESSION_COOKIE = process.env.AUTH_SESSION_COOKIE || "better-auth.session_token";

export async function middleware(request: NextRequest) {
  if (AUTH_DISABLED) {
    return NextResponse.next();
  }

  const pathname = request.nextUrl.pathname;

  // Public routes that don't require auth
  const publicRoutes = ["/auth", "/api/auth"];
  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Check for session cookie
  const sessionCookie = request.cookies.get(SESSION_COOKIE);

  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
