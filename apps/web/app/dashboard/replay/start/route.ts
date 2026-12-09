import { sessionCookie } from "@/lib/session";
import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  const protocol = process.env.NODE_ENV === "production" ? "https:" : request.nextUrl.protocol;
  if (!host || request.headers.get("origin") !== `${protocol}//${host}`) {
    return new Response("Invalid origin", { status: 403 });
  }
  const redirect = (location: string) =>
    new NextResponse(null, {
      status: 303,
      headers: { Location: location },
    });
  const token = request.cookies.get(sessionCookie)?.value;
  if (!token) return redirect("/auth");

  const api =
    process.env.REPLAY_API_URL ||
    (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:3001");
  if (!api) return redirect("/dashboard/replay?error=unavailable");

  const form = await request.formData().catch(() => null);
  if (!form) return redirect("/dashboard/replay?error=input");
  const fields = [
    "projectId",
    "traceId",
    "spanId",
    "prompt",
    "budgetUsd",
    "recipe",
    "comparison",
    "maxOutputTokens",
  ];
  const body = Object.fromEntries(fields.map((key) => [key, form.get(key) || undefined]));
  const response = await fetch(new URL("/v1/replay/experiments", api), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null);
  if (!response?.ok) {
    const error =
      response?.status === 403
        ? "disabled"
        : response?.status === 422 || response?.status === 404
          ? "span"
          : response?.status === 400
            ? "input"
            : "unavailable";
    return redirect(`/dashboard/replay?error=${error}`);
  }
  const result = (await response.json()) as { id: string };
  return redirect(`/dashboard/replay/${encodeURIComponent(result.id)}`);
}
