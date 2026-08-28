"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckSquare,
  Clock,
  FileCheck2,
  FileText,
  FolderKanban,
  Gauge,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { authService } from "@/services/authService";
import { authToken } from "@/services/apiClient";
import { settingsService } from "@/services/settingsService";

const navItems: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/estimates", label: "Estimates", icon: FileText },
  { href: "/invoices", label: "Invoices", icon: FileCheck2 },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/payments", label: "Payments", icon: Wallet },
  { href: "/employees", label: "Employees", icon: Users },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/forecast", label: "Forecast", icon: TrendingUp },
  { href: "/time", label: "Time Tracking", icon: Clock },
  { href: "/profitability", label: "Profitability", icon: Gauge },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MOBILE_PRIMARY_HREFS = ["/dashboard", "/projects", "/tasks", "/payments"];
const PIN_STORAGE_KEY = "nextudio_nav_pinned";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dataMode, setDataMode] = useState<"DEMO" | "REAL" | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [pinned, setPinned] = useState(
    () => typeof window !== "undefined" && window.localStorage.getItem(PIN_STORAGE_KEY) === "1",
  );
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!authToken.get()) {
      router.replace("/login");
      return;
    }

    authService
      .me()
      .then(({ user }) => {
        if (user.role === "EMPLOYEE") {
          router.replace("/work");
          return;
        }
        setAllowed(true);
      })
      .catch(() => router.replace("/login"));

    settingsService.get().then((settings) => setDataMode(settings.dataMode)).catch(() => setDataMode(null));
  }, [router]);

  const togglePinned = () => {
    setPinned((current) => {
      const next = !current;
      window.localStorage.setItem(PIN_STORAGE_KEY, next ? "1" : "0");
      return next;
    });
  };

  const logout = () => {
    authService.logout();
    router.replace("/login");
  };

  if (!allowed) return null;

  const isActive = (href: string) =>
    pathname === href || (href !== "/settings" && pathname.startsWith(`${href}/`));

  const labelClass = `whitespace-nowrap transition-opacity duration-150 ${
    pinned ? "opacity-100" : "opacity-0 group-hover:opacity-100"
  }`;

  const primaryItems = navItems.filter((item) => MOBILE_PRIMARY_HREFS.includes(item.href));
  const moreItems = navItems.filter((item) => !MOBILE_PRIMARY_HREFS.includes(item.href));

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-neutral-950">
      {/* Desktop icon rail — collapsed by default, expands on hover or when pinned. */}
      <aside
        className={`group fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-neutral-200 bg-white transition-[width] duration-200 lg:flex ${
          pinned ? "lg:w-64" : "lg:w-16 lg:hover:w-64 lg:hover:shadow-2xl"
        }`}
      >
        <Link href="/dashboard" className="flex shrink-0 items-center gap-3 overflow-hidden border-b border-neutral-100 px-4 py-5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-neutral-950 text-sm font-semibold text-white">
            N
          </span>
          <span className={`min-w-0 ${labelClass}`}>
            <span className="block text-[10px] font-medium uppercase tracking-[0.24em] text-neutral-400">Nextudio</span>
            <span className="block text-sm font-semibold tracking-tight">Control</span>
          </span>
        </Link>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-2 py-4">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex items-center gap-3 rounded-md px-2.5 py-2.5 text-sm font-medium transition ${
                  active ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                }`}
              >
                <Icon size={18} strokeWidth={2} className="shrink-0" />
                <span className={labelClass}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-1 overflow-x-hidden border-t border-neutral-100 px-2 py-3">
          {dataMode ? (
            <div className="flex items-center gap-3 px-2.5 py-1.5" title={dataMode === "REAL" ? "Real data" : "Demo data"}>
              <span className={`h-2 w-2 shrink-0 rounded-full ${dataMode === "REAL" ? "bg-neutral-950" : "bg-neutral-300"}`} />
              <span className={`text-xs font-medium text-neutral-500 ${labelClass}`}>
                {dataMode === "REAL" ? "Real data" : "Demo data"}
              </span>
            </div>
          ) : null}
          <Link
            href="/settings/setup"
            title="Setup"
            className={`flex items-center gap-3 rounded-md px-2.5 py-2.5 text-sm font-medium transition ${
              pathname === "/settings/setup" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
            }`}
          >
            <SlidersHorizontal size={18} strokeWidth={2} className="shrink-0" />
            <span className={labelClass}>Setup</span>
          </Link>
          <button
            onClick={togglePinned}
            title={pinned ? "Collapse sidebar" : "Keep sidebar open"}
            className="flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-sm font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
          >
            {pinned ? <PanelLeftClose size={18} className="shrink-0" /> : <PanelLeftOpen size={18} className="shrink-0" />}
            <span className={labelClass}>{pinned ? "Collapse" : "Keep open"}</span>
          </button>
          <button
            onClick={logout}
            title="Logout"
            className="flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-sm font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
          >
            <LogOut size={18} strokeWidth={2} className="shrink-0" />
            <span className={labelClass}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar — branding only, no nav clutter. */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 text-xs font-semibold text-white">N</span>
          <span className="text-sm font-semibold tracking-tight">Control</span>
        </Link>
        {dataMode ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              dataMode === "REAL" ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-300 text-neutral-600"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${dataMode === "REAL" ? "bg-white" : "bg-neutral-400"}`} />
            {dataMode === "REAL" ? "REAL" : "DEMO"}
          </span>
        ) : null}
      </header>

      {/* Mobile bottom tab bar. */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-neutral-200 bg-white/95 backdrop-blur lg:hidden">
        {primaryItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                active ? "text-neutral-950" : "text-neutral-400"
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 2} />
              {item.label}
            </Link>
          );
        })}
        <button
          onClick={() => setMoreOpen(true)}
          className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
            moreOpen ? "text-neutral-950" : "text-neutral-400"
          }`}
        >
          <MoreHorizontal size={20} />
          More
        </button>
      </nav>

      {/* Mobile "More" sheet. */}
      {moreOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-neutral-950/30" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-neutral-200 bg-white p-4 pb-8 shadow-[0_-8px_24px_-12px_rgba(20,20,15,0.35)]">
            <div className="flex items-center justify-between pb-3">
              <p className="text-sm font-semibold">More</p>
              <button onClick={() => setMoreOpen(false)} className="text-neutral-400 transition hover:text-neutral-950">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {moreItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex flex-col items-center gap-2 rounded-lg border px-3 py-3 text-xs font-medium ${
                      isActive(item.href) ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 text-neutral-700"
                    }`}
                  >
                    <Icon size={18} />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/settings/setup"
                onClick={() => setMoreOpen(false)}
                className={`flex flex-col items-center gap-2 rounded-lg border px-3 py-3 text-xs font-medium ${
                  pathname === "/settings/setup" ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 text-neutral-700"
                }`}
              >
                <SlidersHorizontal size={18} />
                Setup
              </Link>
              <button
                onClick={() => {
                  setMoreOpen(false);
                  logout();
                }}
                className="flex flex-col items-center gap-2 rounded-lg border border-neutral-200 px-3 py-3 text-xs font-medium text-neutral-700"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <main
        className={`px-4 pb-24 pt-6 transition-[margin] duration-200 sm:px-6 lg:pb-12 lg:pt-10 ${
          pinned ? "lg:ml-64" : "lg:ml-16"
        }`}
      >
        <div className="mx-auto max-w-[1600px]">{children}</div>
      </main>
    </div>
  );
}
