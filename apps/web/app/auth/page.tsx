import Link from "next/link";
import { ArrowRight, KeyRound, ShieldAlert } from "lucide-react";
import { Brand } from "@/components/brand";
import { Badge, Card } from "@/components/ui";

export default function AuthPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-hero-glow" />
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Brand href="/" />
        <Link href="/docs" className="text-[12px] text-muted-foreground hover:text-foreground">
          Documentation
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-7">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-elevated text-brand-200">
              <KeyRound className="h-4.5 w-4.5" />
            </span>
            <Badge tone="amber">
              <ShieldAlert className="h-3 w-3" /> Not configured
            </Badge>
          </div>

          <h1 className="mt-5 font-display text-[2rem] leading-tight text-foreground">
            Sign in to LeanLoop
          </h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            Authentication is disabled in this local build. The dashboard is open so you can test the
            product; production requests still require a valid session cookie.
          </p>

          <div className="mt-5 rounded-lg border border-amber/25 bg-amber-soft p-3.5 text-[11.5px] leading-relaxed text-amber">
            To enable real sign-in, configure a compatible Better Auth version,{" "}
            <code className="rounded bg-black/20 px-1">BETTER_AUTH_SECRET</code> and a transactional
            email provider. See the deployment checklist in the docs.
          </div>

          <Link href="/dashboard" className="btn-primary mt-5 w-full py-2.5">
            Continue to the demo workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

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
