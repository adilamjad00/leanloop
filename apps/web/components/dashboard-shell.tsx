"use client";

import { Brand } from "@/components/brand";
import { cn } from "@/lib/cn";
import { planLabel } from "@/lib/format";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Command,
  CreditCard,
  FileBarChart,
  History,
  Home,
  LifeBuoy,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type NavItem = {
  label: string;
  href: string;
  icon: typeof Home;
  badge?: number;
  accent?: string;
};

type NavGroup = {
  label: string;
  collapsible?: boolean;
  items: NavItem[];
};

const TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/findings": "Findings",
  "/dashboard/traces": "Traces",
  "/dashboard/replay": "Replay lab",
  "/dashboard/report": "Waste report",
  "/dashboard/billing": "Billing",
  "/dashboard/settings": "Settings",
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
  const [showPulse, setShowPulse] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const primary: NavItem[] = useMemo(
    () => [
      { label: "Home", href: "/dashboard", icon: Home },
      { label: "Findings", href: "/dashboard/findings", icon: AlertTriangle, badge: findingsCount },
      { label: "Traces", href: "/dashboard/traces", icon: Activity },
      { label: "Replays", href: "/dashboard/replay", icon: History },
      { label: "Report", href: "/dashboard/report", icon: FileBarChart },
    ],
    [findingsCount],
  );

  const groups: NavGroup[] = useMemo(
    () => [
      {
        label: "Dashboards",
        collapsible: true,
        items: [
          { label: "Workspace", href: "/dashboard", icon: Home, accent: "#7C5CFC" },
          {
            label: "Projects",
            href: "/dashboard/settings",
            icon: Sparkles,
            accent: "#F59E0B",
          },
          { label: "Usage", href: "/dashboard/billing", icon: CreditCard, accent: "#3B82F6" },
        ],
      },
      {
        label: "Modules",
        items: [
          {
            label: "Waste report",
            href: "/dashboard/report",
            icon: FileBarChart,
            accent: "#7CD44D",
          },
          { label: "Replay lab", href: "/dashboard/replay", icon: History, accent: "#EF5350" },
          { label: "Settings", href: "/dashboard/settings", icon: Settings, accent: "#A78BFA" },
          {
            label: "Billing",
            href: "/dashboard/billing",
            icon: CircleDollarSign,
            accent: "#3B82F6",
          },
        ],
      },
    ],
    [],
  );

  const allItems = useMemo(
    () => [
      ...primary,
      ...groups.flatMap((group) => group.items),
      { label: "API documentation", href: "/docs", icon: BookOpen },
      { label: "Quickstart", href: "/docs/quickstart", icon: Sparkles },
    ],
    [primary, groups],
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

  const setupSteps = [
    { label: "Create a workspace", done: true },
    { label: "Connect a project", done: projectCount > 0 },
    { label: "Send a trace", done: spanCount > 0 },
    { label: "Review a finding", done: findingsCount > 0 },
  ];
  const setupDone = setupSteps.filter((step) => step.done).length;

  const crumb =
    Object.entries(TITLES)
      .sort((a, b) => b[0].length - a[0].length)
      .find(([href]) => pathname === href || pathname.startsWith(`${href}/`))?.[1] ?? "Overview";

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setPaletteOpen(false);
    router.push(`/dashboard/traces?search=${encodeURIComponent(query.trim())}`);
  };

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen bg-background">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-line bg-[#080808] transition-transform duration-200 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand row */}
        <div className="flex h-12 items-center justify-between px-3.5">
          <Brand href="/dashboard" compact />
          <div className="flex items-center gap-1.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-full border border-line bg-[#161616] text-[9.5px] font-medium text-muted-foreground">
              {initials || "LL"}
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="text-subtle hover:text-foreground lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Command row */}
        <div className="px-2.5 pb-1 pt-1.5">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-7 w-full items-center gap-1.5 rounded-md border border-line bg-[#101010] px-2 text-left text-[11.5px] text-subtle transition-colors hover:border-[#2E2E2E] hover:text-muted-foreground"
          >
            <Search className="h-3 w-3" />
            Actions
            <span className="ml-auto flex items-center gap-0.5 text-[10px] text-[#5A5A5A]">
              <Command className="h-2.5 w-2.5" />K
            </span>
          </button>
        </div>

        <nav className="mt-2 flex-1 overflow-y-auto px-2.5 pb-4">
          <div className="space-y-px">
            {primary.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex h-[30px] items-center gap-2 rounded-md px-2 text-[12.5px] transition-colors",
                    active
                      ? "bg-[#1A1A1A] text-foreground"
                      : "text-[#9C9C9C] hover:bg-[#121212] hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      active
                        ? "text-foreground"
                        : "text-[#6E6E6E] group-hover:text-muted-foreground",
                    )}
                    strokeWidth={1.7}
                  />
                  <span className="truncate">{item.label}</span>
                  {item.badge ? (
                    <span className="ml-auto rounded bg-[#1E1E1E] px-1.5 text-[10px] tabular-nums text-muted-foreground">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>

          {groups.map((group) => (
            <div key={group.label} className="mt-5">
              <div className="flex h-5 items-center justify-between px-2">
                <p className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#5C5C5C]">
                  {group.label}
                </p>
                <ChevronDown className="h-3 w-3 text-[#4E4E4E]" strokeWidth={1.8} />
              </div>
              <div className="mt-1 space-y-px border-l border-[#1C1C1C] pl-2 ml-2">
                {group.items.map((item) => {
                  const active = isActive(item.href) && item.href !== "/dashboard";
                  return (
                    <Link
                      key={`${group.label}-${item.label}`}
                      href={item.href}
                      className={cn(
                        "flex h-[26px] items-center gap-2 rounded-md px-1.5 text-[12px] transition-colors",
                        active
                          ? "bg-[#1A1A1A] text-foreground"
                          : "text-[#8A8A8A] hover:bg-[#121212] hover:text-foreground",
                      )}
                    >
                      <span
                        className="h-[7px] w-[7px] shrink-0 rounded-[2px]"
                        style={{ background: item.accent }}
                      />
                      <span className="truncate">{item.label}</span>
                      {item.label === "Projects" && projectCount > 0 && (
                        <span className="ml-auto text-[10px] tabular-nums text-[#5C5C5C]">
                          {projectCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-0.5 border-t border-line/70 px-2.5 py-2.5">
          <Link
            href="/dashboard/settings"
            className="flex h-7 items-center gap-2 rounded-md px-1.5 text-[11.5px] text-muted-foreground transition-colors hover:bg-[#121212] hover:text-foreground"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#6E6E6E]" strokeWidth={1.7} />
            Invite teammates
          </Link>
          <Link
            href="/docs"
            className="flex h-7 items-center gap-2 rounded-md px-1.5 text-[11.5px] text-muted-foreground transition-colors hover:bg-[#121212] hover:text-foreground"
          >
            <LifeBuoy className="h-3.5 w-3.5 text-[#6E6E6E]" strokeWidth={1.7} />
            Help and first steps
          </Link>

          <div className="mt-2 rounded-lg border border-line bg-[#0E0E0E] px-2.5 py-2">
            <div className="flex items-center justify-between">
              <p className="text-[11.5px] font-medium text-foreground">Complete setup</p>
              <span className="rounded bg-[#1E1E1E] px-1.5 text-[10px] tabular-nums text-muted-foreground">
                {setupDone}/{setupSteps.length}
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#1E1E1E]">
              <div
                className="h-full rounded-full bg-[#EDEDED]"
                style={{ width: `${Math.max(4, (setupDone / setupSteps.length) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[10px] text-[#5C5C5C]">
              {spanQuota > 0
                ? `${Intl.NumberFormat("en-US", { notation: "compact" }).format(spanCount)} of ${Intl.NumberFormat("en-US", { notation: "compact" }).format(spanQuota)} spans used`
                : "No spans ingested yet"}
            </p>
          </div>

          <div className="group mt-1.5 flex items-center gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-[#121212]">
            <Link href="/dashboard/settings" className="flex min-w-0 flex-1 items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#7C5CFC] to-[#4F33AC] text-[9.5px] font-semibold text-white">
                {initials || "LL"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11.5px] font-medium text-foreground">
                  {workspaceName}
                </p>
                <p className="text-[10px] text-[#5C5C5C]">{planLabel(plan)} plan</p>
              </div>
            </Link>
            <form action="/api/auth/sign-out" method="post">
              <button
                type="submit"
                aria-label="Sign out"
                className="flex h-6 w-6 items-center justify-center rounded text-[#5C5C5C] transition-colors hover:bg-[#1C1C1C] hover:text-foreground"
              >
                <LogOut className="h-3 w-3" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-line bg-[#0A0A0A]/90 px-3 backdrop-blur-xl sm:px-4">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>

          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[12px]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border border-line bg-[#161616]">
              <span className="h-2 w-2 rounded-[2px] bg-[#7C5CFC]" />
            </span>
            <Link
              href="/dashboard"
              className="hidden text-muted-foreground hover:text-foreground sm:block"
            >
              {workspaceName}
            </Link>
            <ChevronRight className="hidden h-3 w-3 text-[#4E4E4E] sm:block" />
            <Link
              href="/dashboard"
              className="hidden items-center gap-1.5 rounded-md border border-line bg-[#111111] px-1.5 py-0.5 text-[11.5px] text-muted-foreground hover:text-foreground sm:flex"
            >
              Workspace
              <ChevronDown className="h-2.5 w-2.5 text-[#5C5C5C]" />
            </Link>
            <ChevronRight className="hidden h-3 w-3 text-[#4E4E4E] sm:block" />
            <span className="truncate text-[12px] font-medium text-foreground">{crumb}</span>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowPulse((value) => !value)}
              aria-pressed={showPulse}
              aria-label="Toggle live updates"
              className={cn(
                "hidden h-7 items-center gap-1.5 rounded-md px-2 text-[11px] transition-colors sm:flex",
                showPulse
                  ? "text-muted-foreground hover:bg-elevated hover:text-foreground"
                  : "text-subtle hover:bg-elevated hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  showPulse ? "bg-emerald animate-pulsebar" : "bg-[#4E4E4E]",
                )}
              />
              {showPulse ? "Live" : "Paused"}
            </button>
            <button
              type="button"
              aria-label="Star workspace"
              className="hidden h-7 w-7 items-center justify-center rounded-md border border-line text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground sm:flex"
            >
              <Star className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
            <Link
              href="/dashboard/report"
              aria-label="Share report"
              className="hidden h-7 w-7 items-center justify-center rounded-md border border-line text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground sm:flex"
            >
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </Link>
            <Link href="/dashboard/findings" className="icon-btn h-7 w-7" aria-label="Findings">
              <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.7} />
            </Link>
            <Link href="/dashboard/settings" className="icon-btn h-7 w-7" aria-label="Settings">
              <Settings className="h-3.5 w-3.5" strokeWidth={1.7} />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-3 py-4 sm:px-4 lg:px-5 lg:py-5">
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 pb-5 pt-1 text-[10.5px] text-[#5C5C5C]">
          <span className="inline-flex items-center gap-1.5">
            <ChevronLeft className="h-3 w-3" />
            <ChevronRight className="h-3 w-3" />
            LeanLoop · AI cost intelligence
          </span>
          <div className="flex items-center gap-3">
            <Link href="/docs" className="hover:text-muted-foreground">
              Docs
            </Link>
            <Link href="/docs/security" className="hover:text-muted-foreground">
              Security
            </Link>
            <Link href="/docs/privacy" className="hover:text-muted-foreground">
              Privacy
            </Link>
          </div>
        </footer>
      </div>

      {paletteOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm">
          <button
            type="button"
            aria-label="Close search"
            className="absolute inset-0"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="relative w-full max-w-[560px] overflow-hidden rounded-xl border border-line bg-[#0E0E0E] shadow-pop">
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
                className="h-12 flex-1 bg-transparent text-[13px] text-foreground placeholder:text-subtle focus:outline-none"
              />
              <button
                type="submit"
                className="rounded border border-line bg-[#181818] px-2 py-1 text-[10.5px] text-muted-foreground"
              >
                Enter
              </button>
            </form>
            <div className="max-h-[320px] overflow-y-auto p-1.5">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-[12px] text-subtle">No matches</p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={`${item.href}-${item.label}`}
                      type="button"
                      onClick={() => {
                        setPaletteOpen(false);
                        router.push(item.href);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] text-muted-foreground hover:bg-[#181818] hover:text-foreground"
                    >
                      <Icon className="h-4 w-4 text-subtle" strokeWidth={1.7} />
                      {item.label}
                      <ArrowUpRight className="ml-auto h-3 w-3 text-subtle" />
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
