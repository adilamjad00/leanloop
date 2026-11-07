"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  AlertCircle,
  Zap,
  Clock,
  Settings,
  Menu,
  X,
} from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const pathname = usePathname();

  const navItems = [
    {
      label: "Overview",
      href: "/dashboard",
      icon: LayoutDashboard,
      description: "CPST and key metrics",
    },
    {
      label: "Findings",
      href: "/dashboard/findings",
      icon: AlertCircle,
      description: "Waste issues ranked by impact",
    },
    {
      label: "Traces",
      href: "/dashboard/traces",
      icon: Clock,
      description: "View individual traces",
    },
    {
      label: "Waste Report",
      href: "/dashboard/report",
      icon: Zap,
      description: "Export findings report",
    },
    {
      label: "Settings",
      href: "/dashboard/settings",
      icon: Settings,
      description: "Project and API configuration",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile menu button */}
      <div className="sticky top-0 z-40 flex h-16 items-center border-b border-border bg-card px-4 lg:hidden">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-muted"
        >
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <h1 className="ml-4 text-lg font-semibold text-foreground">LeanLoop</h1>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } fixed inset-y-0 left-0 z-30 w-64 border-r border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0`}
          style={{ top: "4rem" }}
        >
          <nav className="space-y-1 p-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center space-x-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon size={20} />
                  <div className="flex-1">
                    <div>{item.label}</div>
                    <div
                      className={`text-xs ${
                        isActive ? "text-primary-foreground/70" : "text-muted-foreground"
                      }`}
                    >
                      {item.description}
                    </div>
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Workspace switcher */}
          <div className="border-t border-border p-4">
            <button className="w-full rounded-lg border border-input bg-background px-4 py-2 text-left text-sm hover:bg-muted">
              <div className="font-medium text-foreground">Demo Workspace</div>
              <div className="text-xs text-muted-foreground">Switch workspace</div>
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-auto lg:mt-0">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
