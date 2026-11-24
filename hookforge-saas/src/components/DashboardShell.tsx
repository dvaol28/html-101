"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";
import {
  CreditCard,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic2,
  Settings,
  Sparkles,
  Vault,
  X,
  Zap,
} from "lucide-react";
import PaywallModal from "@/components/PaywallModal";
import { createClient } from "@/lib/supabase/client";
import type { UsageInfo } from "@/lib/types";

interface DashboardContextValue {
  usage: UsageInfo;
  setUsage: (usage: UsageInfo) => void;
  openPaywall: (reason?: string) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside <DashboardShell>.");
  return ctx;
}

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/create", label: "Create", icon: Sparkles },
  { href: "/dashboard/vault", label: "Content Vault", icon: Vault },
  { href: "/dashboard/voices", label: "Brand Voices", icon: Mic2 },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

interface ShellProps {
  children: React.ReactNode;
  initialUsage: UsageInfo;
  user: { email: string; name: string | null; avatarUrl: string | null };
}

function CreditMeter({ usage, onUpgrade }: { usage: UsageInfo; onUpgrade: () => void }) {
  if (usage.isPro) {
    return (
      <div className="rounded-xl border border-forge-500/30 bg-gradient-to-br from-forge-500/15 to-ember-500/10 p-4">
        <p className="flex items-center gap-1.5 text-sm font-bold text-forge-300">
          <Zap className="h-4 w-4" /> PRO
        </p>
        <p className="mt-1 text-xs text-zinc-400">Unlimited content packs</p>
      </div>
    );
  }
  const remaining = usage.remainingCredits ?? 0;
  const pct = Math.min(100, (usage.creditsUsed / usage.freeLimit) * 100);
  return (
    <div className="rounded-xl border border-white/10 bg-ink-800 p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-zinc-300">Free credits</span>
        <span className="text-zinc-400">
          {remaining}/{usage.freeLimit} left
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full bg-gradient-to-r from-forge-500 to-ember-500" style={{ width: `${pct}%` }} />
      </div>
      <button type="button" onClick={onUpgrade} className="btn-primary mt-3 w-full !py-2 text-xs">
        <Zap className="h-3.5 w-3.5" /> Go Pro · $9.90/mo
      </button>
    </div>
  );
}

export default function DashboardShell({ children, initialUsage, user }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [usage, setUsage] = useState<UsageInfo>(initialUsage);
  const [paywall, setPaywall] = useState<{ open: boolean; reason: string | null }>({ open: false, reason: null });
  const [mobileOpen, setMobileOpen] = useState(false);

  const openPaywall = useCallback((reason?: string) => setPaywall({ open: true, reason: reason ?? null }), []);
  const closePaywall = useCallback(() => setPaywall({ open: false, reason: null }), []);

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-2 px-2 font-display text-lg font-bold">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-forge-500 to-ember-500">
          <Flame className="h-4 w-4 text-white" />
        </span>
        HookForge<span className="text-forge-400">AI</span>
      </Link>
      <nav className="mt-8 flex-1 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive(href) ? "bg-white/[0.07] text-white" : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
            }`}
          >
            <Icon className={`h-4 w-4 ${isActive(href) ? "text-forge-400" : ""}`} />
            {label}
          </Link>
        ))}
      </nav>
      <CreditMeter usage={usage} onUpgrade={() => openPaywall()} />
      <button type="button" onClick={signOut} className="btn-ghost mt-3 justify-start px-3 py-2 text-sm">
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );

  return (
    <DashboardContext.Provider value={{ usage, setUsage, openPaywall }}>
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-white/5 bg-ink-900/60 p-5 lg:block">
          {sidebar}
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)}>
            <aside className="h-full w-72 border-r border-white/5 bg-ink-900 p-5" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="btn-ghost absolute left-60 top-5" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
              {sidebar}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/5 bg-ink-950/80 px-4 backdrop-blur md:px-8">
            <div className="flex items-center gap-3">
              <button type="button" className="btn-ghost lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/dashboard/create" className="btn-primary !px-4 !py-2">
                <Sparkles className="h-4 w-4" /> New content pack
              </Link>
            </div>
            <div className="flex items-center gap-3">
              {usage.isPro ? (
                <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-forge-500 to-ember-500 px-3 py-1 text-xs font-bold">
                  <Zap className="h-3 w-3" /> PRO
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => openPaywall()}
                  className="rounded-full border border-white/10 px-3 py-1 text-xs font-medium text-zinc-300 hover:border-forge-500/50"
                >
                  {usage.remainingCredits ?? 0}/{usage.freeLimit} free credits
                </button>
              )}
              <div className="flex items-center gap-2">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-700 text-xs font-bold uppercase">
                    {(user.name || user.email).charAt(0)}
                  </span>
                )}
                <span className="hidden text-sm text-zinc-300 md:block">{user.name || user.email}</span>
              </div>
            </div>
          </header>
          <main className="flex-1 px-4 py-8 md:px-8">{children}</main>
        </div>
      </div>
      <PaywallModal open={paywall.open} onClose={closePaywall} reason={paywall.reason} />
    </DashboardContext.Provider>
  );
}
