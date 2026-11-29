import { NextResponse } from "next/server";

// Authentication is not wired up in this checkout: the installed
// `better-auth` version does not provide the adapter/plugin APIs that
// `lib/auth.ts` targets. Until that dependency is upgraded and rewired,
// this endpoint reports the situation instead of breaking page builds.
export async function GET() {
  return NextResponse.json(
    { error: "Authentication is not configured in this environment" },
    { status: 501 },
  );
}

export const POST = GET;
