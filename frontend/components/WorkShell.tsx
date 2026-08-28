"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, History, Timer } from "lucide-react";
import { useEffect } from "react";
import { authService } from "@/services/authService";
import { authToken } from "@/services/apiClient";

const navItems = [
  { href: "/work", label: "Today", icon: Timer },
  { href: "/work/history", label: "My Time", icon: History },
];

export function WorkShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!authToken.get()) router.replace("/login");
  }, [router]);

  const logout = () => {
    authService.logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-neutral-950">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <p className="text-sm font-semibold tracking-tight">Nextudio</p>
          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition ${
                    isActive ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100"
                  }`}
                >
                  <Icon size={15} strokeWidth={2} />
                  {item.label}
                </Link>
              );
            })}
            <button
              onClick={logout}
              className="ml-1 flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
            >
              <LogOut size={15} strokeWidth={2} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">{children}</main>
    </div>
  );
}
