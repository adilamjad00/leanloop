import { Brand } from "@/components/brand";
import { ArrowLeft, BookOpen, ExternalLink } from "lucide-react";
import Link from "next/link";

const SECTIONS = [
  {
    title: "Getting started",
    links: [
      { label: "Introduction", href: "/docs" },
      { label: "Quickstart", href: "/docs/quickstart" },
    ],
  },
  {
    title: "Integration",
    links: [
      { label: "TypeScript SDK", href: "/docs/sdk" },
      { label: "OpenTelemetry JSON", href: "/docs/otlp" },
      { label: "Offline CLI", href: "/docs/cli" },
    ],
  },
  {
    title: "Detectors",
    links: [{ label: "Detector catalogue", href: "/docs/detectors" }],
  },
  {
    title: "Trust",
    links: [
      { label: "Security", href: "/docs/security" },
      { label: "Privacy", href: "/docs/privacy" },
    ],
  },
];

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Brand href="/" />
            <span className="hidden text-[10.5px] text-[#5C5C5C] sm:block">Documentation</span>
          </div>
          <nav className="flex items-center gap-2">
            <Link href="/dashboard" className="btn">
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
            <Link href="/dashboard/settings" className="btn hidden sm:inline-flex">
              API keys <ExternalLink className="h-3 w-3" />
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-8 px-4 py-9 sm:px-6">
        <aside className="hidden w-52 shrink-0 md:block">
          <nav className="sticky top-20 space-y-6">
            {SECTIONS.map((section) => (
              <div key={section.title}>
                <p className="section-label">{section.title}</p>
                <ul className="mt-2 space-y-0.5">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="block rounded-md px-2 py-1.5 text-[12.5px] text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <main className="docs-content min-w-0 flex-1">{children}</main>
      </div>

      <footer className="border-t border-line/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 text-[11px] text-subtle sm:px-6">
          <span className="flex items-center gap-1.5">
            <BookOpen className="h-3 w-3" /> LeanLoop documentation
          </span>
          <div className="flex gap-4">
            <Link href="/docs/security" className="hover:text-muted-foreground">
              Security
            </Link>
            <Link href="/docs/privacy" className="hover:text-muted-foreground">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
