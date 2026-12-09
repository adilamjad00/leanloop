"use server";

import { sessionCookie } from "@/lib/session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

const checkoutPlanSchema = z.enum(["early", "starter", "professional"]);

function apiBase(): string {
  return (
    process.env.REPLAY_API_URL ||
    (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:3001")
  );
}

async function sessionToken(): Promise<string | null> {
  return (await cookies()).get(sessionCookie)?.value ?? null;
}

async function callBillingApi(
  path: string,
  body: unknown,
): Promise<Record<string, unknown> | null> {
  const token = await sessionToken();
  const api = apiBase();
  if (!token || !api) return null;

  const response = await fetch(new URL(path, api), {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json().catch(() => null)) as Record<string, unknown> | null;
}

export async function startCheckout(formData: FormData) {
  const planId = checkoutPlanSchema.safeParse(formData.get("planId"));
  if (!planId.success) redirect("/dashboard/billing?error=plan");

  const result = await callBillingApi("/v1/billing/subscription", {
    planId: planId.data,
  });
  const checkoutUrl = result?.checkoutUrl;
  if (typeof checkoutUrl !== "string") redirect("/dashboard/billing?error=checkout");

  redirect(checkoutUrl);
}

export async function openBillingPortal() {
  const result = await callBillingApi("/v1/billing/portal", {});
  const portalUrl = result?.portalUrl;
  if (typeof portalUrl !== "string") redirect("/dashboard/billing?error=portal");

  redirect(portalUrl);
}
