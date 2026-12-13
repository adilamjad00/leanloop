import { Brand } from "@/components/brand";
import { Card } from "@/components/ui";
import { KeyRound } from "lucide-react";
import Link from "next/link";

export default async function AuthPage({
  searchParams,
}: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-hero-glow" />
      <header className="relative z-10 mx-auto flex h-12 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Brand href="/" />
        <Link href="/docs" className="text-[12px] text-muted-foreground hover:text-foreground">
          Documentation
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-7">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand/30 bg-brand/15 text-brand-200">
            <KeyRound className="h-4.5 w-4.5" />
          </span>
          <h1 className="mt-5 font-display text-[2rem] leading-tight text-foreground">
            Sign in to LeanLoop
          </h1>
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            Enter the one-time code from your workspace administrator.
          </p>
          {error === "invalid" && (
            <p role="alert" className="mt-4 text-sm text-amber">
              This code is invalid, expired, or already used. Ask your administrator for a new code.
            </p>
          )}
          <form action="/api/auth/sign-in" method="post" className="mt-5 space-y-4">
            <label className="block text-sm">
              Sign-in code
              <input
                name="code"
                type="password"
                autoComplete="one-time-code"
                required
                className="mt-2 block w-full rounded-md border border-line bg-surface px-3 py-2"
              />
            </label>
            <button type="submit" className="btn-primary w-full py-2.5">
              Sign in
            </button>
          </form>

          <div className="mt-3 flex items-center justify-center gap-3 text-[11px] text-subtle">
            <Link href="/docs/security" className="hover:text-muted-foreground">
              Security model
            </Link>
            <span className="text-line">·</span>
            <Link href="/docs/quickstart" className="hover:text-muted-foreground">
              Local setup
            </Link>
          </div>
        </Card>
      </main>

      <footer className="relative z-10 pb-6 text-center text-[10.5px] text-subtle">
        LeanLoop · AI cost intelligence
      </footer>
    </div>
  );
}
