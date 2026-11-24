import Link from "next/link";
import { ArrowRight, Flame, Heart, Layers, Mic2, Rocket, Sparkles, Vault, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/usage";
import { STATUS_STYLES, timeAgo } from "@/lib/format";
import type { Generation } from "@/lib/types";

export const metadata = { title: "Overview" };

type Row = Pick<Generation, "id" | "title" | "status" | "is_favorite" | "virality_score" | "created_at">;

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: rows }, { data: profile }, { count: voiceCount }, usage] = await Promise.all([
    supabase
      .from("generations")
      .select("id, title, status, is_favorite, virality_score, created_at")
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("brand_voices").select("id", { count: "exact", head: true }),
    getUsage(supabase, user.id),
  ]);

  const generations = (rows ?? []) as Row[];
  const total = generations.length;
  const published = generations.filter((g) => g.status === "published").length;
  const favorites = generations.filter((g) => g.is_favorite).length;
  const avgVirality = total ? Math.round(generations.reduce((s, g) => s + g.virality_score, 0) / total) : 0;
  const recent = generations.slice(0, 5);
  const firstName = profile?.full_name?.split(" ")[0];

  const kpis = [
    { label: "Content packs", value: total, sub: `${total * 4} platform drafts`, icon: Layers },
    { label: "Published", value: published, sub: total ? `${Math.round((published / total) * 100)}% of packs` : "Ship your first", icon: Rocket },
    { label: "Avg. virality", value: avgVirality, sub: "out of 100", icon: Flame },
    {
      label: usage.isPro ? "Plan" : "Free credits left",
      value: usage.isPro ? "PRO" : usage.remainingCredits ?? 0,
      sub: usage.isPro ? "Unlimited generations" : `of ${usage.freeLimit} free packs`,
      icon: Zap,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">
          {firstName ? `Welcome back, ${firstName}` : "Welcome to HookForge"} 👋
        </h1>
        <p className="mt-1 text-zinc-400">Turn your next idea into a week of content.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{label}</span>
              <Icon className="h-4 w-4 text-forge-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold">{value}</p>
            <p className="mt-1 text-xs text-zinc-500">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/dashboard/create" className="card group relative overflow-hidden p-6 transition hover:border-forge-500/40">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-forge-500/20 blur-2xl" />
          <Sparkles className="h-6 w-6 text-forge-400" />
          <h3 className="mt-3 font-semibold">Forge a new pack</h3>
          <p className="mt-1 text-sm text-zinc-400">One idea → X, LinkedIn, Shorts &amp; newsletter.</p>
          <ArrowRight className="mt-4 h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-forge-400" />
        </Link>
        <Link href="/dashboard/voices" className="card group p-6 transition hover:border-forge-500/40">
          <Mic2 className="h-6 w-6 text-forge-400" />
          <h3 className="mt-3 font-semibold">Train a Brand Voice</h3>
          <p className="mt-1 text-sm text-zinc-400">
            {voiceCount ? `${voiceCount} voice${voiceCount === 1 ? "" : "s"} trained.` : "Make every draft sound like you."}
          </p>
          <ArrowRight className="mt-4 h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-forge-400" />
        </Link>
        <Link href="/dashboard/vault" className="card group p-6 transition hover:border-forge-500/40">
          <Vault className="h-6 w-6 text-forge-400" />
          <h3 className="mt-3 font-semibold">Open your Vault</h3>
          <p className="mt-1 text-sm text-zinc-400">
            {favorites ? `${favorites} favorite${favorites === 1 ? "" : "s"} saved.` : "Search, favorite and track status."}
          </p>
          <ArrowRight className="mt-4 h-4 w-4 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-forge-400" />
        </Link>
      </div>

      <div className="card">
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <h2 className="font-semibold">Recent content packs</h2>
          <Link href="/dashboard/vault" className="text-sm text-forge-400 hover:text-forge-300">View all</Link>
        </div>
        {recent.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-zinc-600" />
            <p className="mt-3 font-medium">No content packs yet</p>
            <p className="mt-1 text-sm text-zinc-500">Your first one takes less than a minute.</p>
            <Link href="/dashboard/create" className="btn-primary mt-5">Forge my first pack</Link>
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {recent.map((g) => (
              <li key={g.id}>
                <Link href={`/dashboard/create?id=${g.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-white/[0.02]">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forge-500/10 font-display text-sm font-bold text-forge-300">
                    {g.virality_score}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{g.title}</p>
                    <p className="text-xs text-zinc-500">{timeAgo(g.created_at)}</p>
                  </div>
                  {g.is_favorite && <Heart className="h-4 w-4 fill-ember-500 text-ember-500" />}
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[g.status].className}`}>
                    {STATUS_STYLES[g.status].label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
