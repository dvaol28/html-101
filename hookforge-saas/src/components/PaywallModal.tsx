"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Lock, X, Zap } from "lucide-react";

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  /** Optional context line, e.g. "You've used all 3 free content packs." */
  reason?: string | null;
}

const PERKS = [
  "Unlimited AI content packs",
  "Custom Brand Voices trained on your writing",
  "Content Vault status tracker",
  "URL & transcript import",
  "Every new tool, instantly",
];

export async function startCheckout(): Promise<string | null> {
  const res = await fetch("/api/stripe/checkout", { method: "POST" });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (res.ok && data.url) {
    window.location.href = data.url;
    return null;
  }
  return data.error ?? "We couldn't start checkout. Please try again.";
}

export default function PaywallModal({ open, onClose, reason }: PaywallModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function upgrade() {
    setLoading(true);
    setError(null);
    const err = await startCheckout();
    if (err) {
      setError(err);
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
    >
      <div
        className="card relative w-full max-w-md animate-fade-up overflow-hidden border-forge-500/30 p-8 shadow-glow"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-forge-500/25 blur-3xl" />
        <button type="button" onClick={onClose} className="btn-ghost absolute right-4 top-4" aria-label="Close">
          <X className="h-4 w-4" />
        </button>

        <div className="relative">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-forge-500 to-ember-500">
            {reason ? <Lock className="h-6 w-6 text-white" /> : <Zap className="h-6 w-6 text-white" />}
          </div>
          <h2 id="paywall-title" className="mt-5 font-display text-2xl font-bold">
            Unlock unlimited content
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            {reason ?? "Go Pro and turn every idea into a full multi-platform content pack."}
          </p>

          <div className="mt-6 flex items-baseline gap-1">
            <span className="font-display text-4xl font-bold">$9.90</span>
            <span className="text-zinc-500">/month</span>
          </div>
          <p className="text-xs text-zinc-500">Cancel anytime from your billing page.</p>

          <ul className="mt-6 space-y-2.5">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-center gap-3 text-sm text-zinc-200">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-forge-500/15">
                  <Check className="h-3 w-3 text-forge-400" />
                </span>
                {perk}
              </li>
            ))}
          </ul>

          {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <button type="button" onClick={upgrade} disabled={loading} className="btn-primary mt-7 w-full py-3 text-base">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            Upgrade to Pro — $9.90/mo
          </button>
          <button type="button" onClick={onClose} className="mt-3 w-full text-center text-xs text-zinc-500 hover:text-zinc-300">
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
