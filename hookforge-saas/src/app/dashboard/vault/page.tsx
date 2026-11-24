"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Copy, Check, Heart, Loader2, Lock, Pencil, Search, Sparkles, Trash2 } from "lucide-react";
import { useDashboard } from "@/components/DashboardShell";
import { packToPlainText } from "@/components/ContentPackViewer";
import { createClient } from "@/lib/supabase/client";
import { STATUS_STYLES, formatDate } from "@/lib/format";
import { GENERATION_STATUSES, type ApiError, type Generation, type GenerationStatus } from "@/lib/types";

type Filter = "all" | GenerationStatus | "favorites";

export default function VaultPage() {
  const { usage, openPaywall } = useDashboard();
  const [items, setItems] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    createClient()
      .from("generations")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error: loadError }) => {
        if (loadError) setError("Couldn't load your Vault. Refresh to try again.");
        setItems((data ?? []) as Generation[]);
        setLoading(false);
      });
  }, []);

  const counts = useMemo(
    () => ({
      all: items.length,
      favorites: items.filter((i) => i.is_favorite).length,
      draft: items.filter((i) => i.status === "draft").length,
      scheduled: items.filter((i) => i.status === "scheduled").length,
      published: items.filter((i) => i.status === "published").length,
    }),
    [items],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "favorites" && !item.is_favorite) return false;
      if (filter !== "all" && filter !== "favorites" && item.status !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.input_text.toLowerCase().includes(q) ||
        item.content.linkedin.hook.toLowerCase().includes(q) ||
        item.content.twitter.hooks.some((h) => h.toLowerCase().includes(q))
      );
    });
  }, [items, query, filter]);

  async function update(id: string, body: Partial<Pick<Generation, "status" | "is_favorite">>) {
    setBusyId(id);
    setError(null);
    const res = await fetch(`/api/generations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({ error: "Unexpected server response." }))) as { generation: Generation } | ApiError;
    setBusyId(null);
    if (!res.ok || "error" in data) {
      const err = data as ApiError;
      if (err.code === "PAYWALL") openPaywall(err.error);
      else setError(err.error);
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === id ? data.generation : i)));
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this content pack? This can't be undone.")) return;
    setBusyId(id);
    const res = await fetch(`/api/generations/${id}`, { method: "DELETE" });
    setBusyId(null);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as Partial<ApiError>;
      setError(data.error ?? "Couldn't delete that content pack.");
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  async function copyThread(item: Generation) {
    try {
      await navigator.clipboard.writeText(packToPlainText(item.content, "x"));
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setError("Couldn't access your clipboard.");
    }
  }

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "favorites", label: "Favorites" },
    { key: "draft", label: "Drafts" },
    { key: "scheduled", label: "Scheduled" },
    { key: "published", label: "Published" },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Content Vault</h1>
          <p className="mt-1 text-zinc-400">Every pack you&apos;ve forged, ready to edit, copy and publish.</p>
        </div>
        {!usage.isPro && (
          <button type="button" onClick={() => openPaywall("Track every pack from draft to published with HookForge Pro.")} className="btn-secondary">
            <Lock className="h-4 w-4 text-forge-400" /> Unlock status tracker
          </button>
        )}
      </div>

      <div className="card mb-5 flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input className="input pl-10" placeholder="Search titles, hooks, ideas…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                filter === key ? "bg-forge-500/15 text-forge-300" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
              }`}
            >
              {label} <span className="ml-1 text-zinc-600">{counts[key]}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card h-48 animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-zinc-600" />
          <p className="mt-3 font-medium">{items.length === 0 ? "Your Vault is empty" : "No packs match your filters"}</p>
          <p className="mt-1 text-sm text-zinc-500">
            {items.length === 0 ? "Forge your first content pack to fill it up." : "Try a different search or filter."}
          </p>
          {items.length === 0 && (
            <Link href="/dashboard/create" className="btn-primary mt-5">Forge a content pack</Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((item) => (
            <article key={item.id} className="card flex flex-col p-5 transition hover:border-white/15">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{item.title}</h3>
                  <p className="text-xs text-zinc-500">
                    {formatDate(item.created_at)} · Virality <span className="font-semibold text-forge-300">{item.virality_score}</span>
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busyId === item.id}
                  onClick={() => update(item.id, { is_favorite: !item.is_favorite })}
                  aria-label="Toggle favorite"
                >
                  <Heart className={`h-4 w-4 ${item.is_favorite ? "fill-ember-500 text-ember-500" : ""}`} />
                </button>
              </div>
              <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-zinc-400">{item.content.twitter.hooks[0] ?? item.input_text}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-4">
                <select
                  className={`rounded-lg border bg-transparent px-2.5 py-1.5 text-xs font-medium outline-none ${STATUS_STYLES[item.status].className}`}
                  value={item.status}
                  disabled={busyId === item.id}
                  onChange={(e) => update(item.id, { status: e.target.value as GenerationStatus })}
                >
                  {GENERATION_STATUSES.map((s) => (
                    <option key={s} value={s} className="bg-ink-900 text-zinc-100">
                      {STATUS_STYLES[s].label}
                      {!usage.isPro && s !== item.status ? " (Pro)" : ""}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  {busyId === item.id && <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />}
                  <button type="button" className="btn-ghost" onClick={() => copyThread(item)}>
                    {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    Thread
                  </button>
                  <Link href={`/dashboard/create?id=${item.id}`} className="btn-ghost">
                    <Pencil className="h-3.5 w-3.5" /> Open
                  </Link>
                  <button type="button" className="btn-ghost hover:text-red-400" disabled={busyId === item.id} onClick={() => remove(item.id)} aria-label="Delete">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
