import type { SupabaseClient } from "@supabase/supabase-js";
import type { Subscription, UsageInfo } from "@/lib/types";

export const FREE_LIMIT = 3;
export const PRO_PRICE_LABEL = "$9.90";

export function isActiveSubscription(sub: Pick<Subscription, "status" | "current_period_end"> | null): boolean {
  if (!sub) return false;
  if (sub.status !== "active" && sub.status !== "trialing") return false;
  if (sub.current_period_end && new Date(sub.current_period_end).getTime() < Date.now()) return false;
  return true;
}

/**
 * Returns plan + credit usage for a user. Works with any Supabase client
 * that can read the user's profile and subscriptions (RLS-scoped or admin).
 */
export async function getUsage(supabase: SupabaseClient, userId: string): Promise<UsageInfo> {
  const [{ data: profile }, { data: subs }] = await Promise.all([
    supabase.from("profiles").select("credits_used").eq("id", userId).maybeSingle(),
    supabase
      .from("subscriptions")
      .select("status, current_period_end")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
  ]);

  const isPro = (subs ?? []).some((s) => isActiveSubscription(s as Pick<Subscription, "status" | "current_period_end">));
  const creditsUsed = profile?.credits_used ?? 0;

  return {
    isPro,
    creditsUsed,
    freeLimit: FREE_LIMIT,
    remainingCredits: isPro ? null : Math.max(FREE_LIMIT - creditsUsed, 0),
  };
}
