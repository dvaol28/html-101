import { AlertTriangle, Check, CheckCircle2, CreditCard, XCircle, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getUsage, isActiveSubscription } from "@/lib/usage";
import { formatDate } from "@/lib/format";
import type { Subscription } from "@/lib/types";
import { ManageButton, UpgradeButton } from "./BillingActions";

export const metadata = { title: "Billing" };
export const dynamic = "force-dynamic";

const PRO_FEATURES = [
  "Unlimited AI content packs",
  "Custom Brand Voices trained on your writing",
  "Content Vault status tracker (draft → scheduled → published)",
  "URL & transcript import",
  "Instant access to every new tool",
];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; canceled?: string }>;
}) {
  const { success, canceled } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [usage, { data: subs }, { data: profile }] = await Promise.all([
    getUsage(supabase, user.id),
    supabase.from("subscriptions").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("profiles").select("stripe_customer_id").eq("id", user.id).maybeSingle(),
  ]);

  const subscriptions = (subs ?? []) as Subscription[];
  const activeSub = subscriptions.find((s) => isActiveSubscription(s)) ?? null;
  const latestSub = subscriptions[0] ?? null;
  const pastDue = latestSub && ["past_due", "unpaid", "incomplete"].includes(latestSub.status);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Billing</h1>
        <p className="mt-1 text-zinc-400">Manage your HookForge plan.</p>
      </div>

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Welcome to HookForge Pro! 🎉</p>
            <p className="mt-0.5 text-emerald-300/80">
              {usage.isPro ? "Unlimited generations are unlocked." : "We're confirming your payment. This page will show Pro within a few seconds — refresh if needed."}
            </p>
          </div>
        </div>
      )}
      {canceled && (
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-zinc-300">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500" /> Checkout canceled. No charge was made.
        </div>
      )}
      {pastDue && !usage.isPro && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          There&apos;s a problem with your last payment. Update your card to restore Pro.
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className={`card relative overflow-hidden p-8 ${usage.isPro ? "border-forge-500/40 shadow-glow" : ""}`}>
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-forge-500/20 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                HookForge Pro <Zap className="h-4 w-4 text-forge-400" />
              </h2>
              {usage.isPro && (
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">Active</span>
              )}
            </div>
            <p className="mt-4 font-display text-5xl font-bold">
              $9.90<span className="text-lg font-medium text-zinc-500">/month</span>
            </p>
            <ul className="mt-6 space-y-3">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-zinc-200">
                  <Check className="h-4 w-4 shrink-0 text-forge-400" /> {f}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              {usage.isPro ? (
                <>
                  {activeSub?.current_period_end && (
                    <p className="mb-4 text-sm text-zinc-400">
                      {activeSub.cancel_at_period_end ? "Your plan ends on " : "Renews on "}
                      <span className="font-semibold text-zinc-200">{formatDate(activeSub.current_period_end)}</span>
                      {activeSub.cancel_at_period_end && ". You can resume anytime before then."}
                    </p>
                  )}
                  <ManageButton />
                </>
              ) : (
                <UpgradeButton />
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Current plan</p>
            <p className="mt-2 font-display text-2xl font-bold">{usage.isPro ? "Pro" : "Free"}</p>
            {!usage.isPro && (
              <>
                <p className="mt-1 text-sm text-zinc-400">
                  {usage.creditsUsed} of {usage.freeLimit} free packs used
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-forge-500 to-ember-500"
                    style={{ width: `${Math.min(100, (usage.creditsUsed / usage.freeLimit) * 100)}%` }}
                  />
                </div>
              </>
            )}
          </div>
          <div className="card p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <CreditCard className="h-4 w-4 text-zinc-400" /> Payments by Stripe
            </p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-500">
              Secure checkout. Cancel or update your card anytime from the customer portal. You keep Pro until the end of
              your billing period.
            </p>
            {!usage.isPro && profile?.stripe_customer_id && (
              <div className="mt-4">
                <ManageButton />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
