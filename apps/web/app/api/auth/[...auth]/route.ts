import {
  redeemSignInCode,
  revokeSession,
  sessionCookie,
  sessionLifetimeSeconds,
} from "@/lib/session";
import { type NextRequest, NextResponse } from "next/server";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  secure: process.env.NODE_ENV === "production",
} as const;

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const protocol = process.env.NODE_ENV === "production" ? "https:" : request.nextUrl.protocol;
  if (!host || origin !== `${protocol}//${host}`) {
    return new Response("Invalid origin", { status: 403 });
  }

  if (request.nextUrl.pathname === "/api/auth/sign-out") {
    await revokeSession(request.cookies.get(sessionCookie)?.value);
    const response = new NextResponse(null, { status: 303, headers: { Location: "/auth" } });
    response.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
    return response;
  }
  if (request.nextUrl.pathname !== "/api/auth/sign-in") {
    return new Response(null, { status: 404 });
  }

  const form = await request.formData().catch(() => null);
  const code = form?.get("code");
  const token = typeof code === "string" ? await redeemSignInCode(code.trim()) : null;
  if (!token) {
    return new NextResponse(null, { status: 303, headers: { Location: "/auth?error=invalid" } });
  }

  await revokeSession(request.cookies.get(sessionCookie)?.value);
  const response = new NextResponse(null, { status: 303, headers: { Location: "/dashboard" } });
  response.cookies.set(sessionCookie, token, { ...cookieOptions, maxAge: sessionLifetimeSeconds });
  return response;
}
