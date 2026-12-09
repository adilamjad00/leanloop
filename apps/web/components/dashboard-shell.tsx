"use client";

import { Brand } from "@/components/brand";
import { cn } from "@/lib/cn";
import { planLabel } from "@/lib/format";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  BookOpen,
  ChevronDown,
  Command,
  CreditCard,
  FileBarChart,
  Gauge,
  History,
  LifeBuoy,
  Menu,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type NavItem = {
  label: string;
  href: string;
  icon: typeof Gauge;
  badge?: number;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

export function DashboardShell({
  children,
  workspaceName,
  plan,
  findingsCount,
  projectCount,
  spanCount,
  spanQuota,
}: {
  children: React.ReactNode;
  workspaceName: string;
  plan: string;
  findingsCount: number;
  projectCount: number;
  spanCount: number;
  spanQuota: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const groups: NavGroup[] = useMemo(
    () => [
      {
        label: "Overview",
        items: [
          { label: "Dashboard", href: "/dashboard", icon: Gauge },
          {
            label: "Findings",
            href: "/dashboard/findings",
            icon: AlertTriangle,
            badge: findingsCount,
          },
          { label: "Waste report", href: "/dashboard/report", icon: FileBarChart },
        ],
      },
      {
        label: "Observability",
        items: [
          { label: "Traces", href: "/dashboard/traces", icon: Activity },
          { label: "Replays", href: "/dashboard/replay", icon: History },
        ],
      },
      {
        label: "Admin",
        items: [
          { label: "Settings", href: "/dashboard/settings", icon: Settings },
          { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
        ],
      },
    ],
    [findingsCount],
  );

  const allItems = useMemo(
    () => [
      ...groups.flatMap((group) => group.items),
      { label: "API documentation", href: "/docs", icon: BookOpen },
      { label: "Quickstart", href: "/docs/quickstart", icon: Sparkles },
    ],
    [groups],
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return allItems;
    const q = query.toLowerCase();
    return allItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [allItems, query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
      if (event.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const id = paletteOpen ? window.setTimeout(() => inputRef.current?.focus(), 30) : undefined;
    if (!paletteOpen) setQuery("");
    return () => {
      if (id) window.clearTimeout(id);
    };
  }, [paletteOpen]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: close the mobile drawer whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const initials = workspaceName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  const usagePercent = spanQuota > 0 ? Math.min(100, (spanCount / spanQuota) * 100) : 0;

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setPaletteOpen(false);
    router.push(`/dashboard/traces?search=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-line/70 bg-[#0B0B0D] transition-transform duration-200 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Brand />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="text-subtle hover:text-foreground lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-3">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex flex-1 items-center gap-2 rounded-lg border border-line/80 bg-surface px-3 py-2 text-left text-[12px] text-subtle transition-colors hover:border-line hover:text-muted-foreground"
          >
            <Search className="h-3.5 w-3.5" />
            Search…
            <span className="ml-auto flex items-center gap-0.5 rounded border border-line bg-elevated px-1 py-0.5 text-[10px] text-subtle">
              <Command className="h-2.5 w-2.5" />K
            </span>
          </button>
        </div>

        <nav className="mt-5 flex-1 space-y-6 overflow-y-auto px-3 pb-6">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5C5C66]">
                {group.label}
              </p>
              <div className="mt-2 space-y-0.5">
                {group.items.map((item) => {
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[13px] transition-colors",
                        active
                          ? "bg-elevated text-foreground"
                          : "text-[#9A9AA3] hover:bg-surface hover:text-foreground",
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r bg-brand-300" />
                      )}
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-brand-200"
                            : "text-[#6E6E78] group-hover:text-muted-foreground",
                        )}
                        strokeWidth={1.8}
                      />
                      <span className="truncate">{item.label}</span>
                      {item.badge ? (
                        <span className="ml-auto rounded-md border border-line bg-[#1A1A1D] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-line/70 p-3">
          <div className="rounded-lg border border-line/70 bg-surface px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-subtle">Span usage</span>
              <span className="tabular-nums text-muted-foreground">
                {Intl.NumberFormat("en-US", { notation: "compact" }).format(spanCount)} /{" "}
                {Intl.NumberFormat("en-US", { notation: "compact" }).format(spanQuota)}
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-elevated">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand to-brand-300"
                style={{ width: `${Math.max(2, usagePercent)}%` }}
              />
            </div>
            <p className="mt-2 text-[10px] text-[#5C5C66]">
              {projectCount} project{projectCount === 1 ? "" : "s"} connected
            </p>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-line/70 bg-surface p-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-brand-500 to-brand-800 text-[11px] font-semibold text-white">
              {initials || "LL"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium text-foreground">{workspaceName}</p>
              <p className="text-[10.5px] text-subtle">{planLabel(plan)} plan</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-subtle" />
          </div>
        </div>
      </aside>

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line/70 bg-background/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 w-full max-w-[320px] items-center gap-2 rounded-lg border border-line/80 bg-surface px-3 text-left text-[12.5px] text-subtle transition-colors hover:border-line hover:text-muted-foreground md:flex"
          >
            <Search className="h-3.5 w-3.5" />
            Search traces, findings, projects…
            <span className="ml-auto flex items-center gap-0.5 rounded border border-line bg-elevated px-1 py-0.5 text-[10px]">
              <Command className="h-2.5 w-2.5" />K
            </span>
          </button>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/dashboard/settings"
              className="hidden items-center gap-1.5 rounded-md border border-line bg-elevated px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground sm:flex"
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </Link>
            <Link
              href="/docs"
              className="hidden items-center gap-1.5 rounded-md border border-line bg-elevated px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground sm:flex"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Help
            </Link>
            <Link
              href="/dashboard/findings"
              className="relative rounded-md border border-line bg-elevated p-2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Findings notification"
            >
              <Bell className="h-4 w-4" />
              {findingsCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-300 ring-2 ring-elevated" />
              )}
            </Link>
            <div className="ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-elevated text-[11px] font-semibold text-foreground">
              {initials || "LL"}
            </div>
          </div>
        </header>

        <form
          action="/api/auth/sign-out"
          method="post"
          className="mx-auto flex max-w-[1440px] justify-end px-4 pt-3 sm:px-6 lg:px-8"
        >
          <button type="submit" className="btn-ghost">
            Sign out
          </button>
        </form>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {paletteOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm">
          <button
            type="button"
            aria-label="Close search"
            className="absolute inset-0"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="relative w-full max-w-[560px] overflow-hidden rounded-xl border border-line bg-[#141416] shadow-2xl">
            <form
              onSubmit={submitSearch}
              className="flex items-center gap-2 border-b border-line px-4"
            >
              <Search className="h-4 w-4 text-subtle" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search pages or a trace ID…"
                className="h-12 flex-1 bg-transparent text-[13.5px] text-foreground placeholder:text-subtle focus:outline-none"
              />
              <button
                type="submit"
                className="rounded border border-line bg-elevated px-2 py-1 text-[10.5px] text-muted-foreground"
              >
                Enter
              </button>
            </form>
            <div className="max-h-[320px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-[12.5px] text-subtle">No matches</p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setPaletteOpen(false);
                        router.push(item.href);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-muted-foreground hover:bg-elevated hover:text-foreground"
                    >
                      <Icon className="h-4 w-4 text-subtle" strokeWidth={1.8} />
                      {item.label}
                      <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-subtle" />
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[10.5px] text-subtle">
              <span>↑↓ to browse</span>
              <span>↵ to open</span>
              <span className="ml-auto">esc to close</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
