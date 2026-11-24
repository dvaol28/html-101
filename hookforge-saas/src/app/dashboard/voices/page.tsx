"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, Loader2, Lock, Mic2, Sparkles, Trash2, X, Zap } from "lucide-react";
import { useDashboard } from "@/components/DashboardShell";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/format";
import type { ApiError, BrandVoice } from "@/lib/types";

const MIN_SAMPLE = 200;

function VoiceCard({ voice, onDelete, deleting }: { voice: BrandVoice; onDelete: () => void; deleting: boolean }) {
  const g = voice.style_guide;
  return (
    <article className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-forge-500/20 to-ember-500/20">
            <Mic2 className="h-5 w-5 text-forge-300" />
          </div>
          <div>
            <h3 className="font-semibold">{voice.name}</h3>
            <p className="text-xs text-zinc-500">Trained {formatDate(voice.created_at)}</p>
          </div>
        </div>
        <button type="button" className="btn-ghost hover:text-red-400" onClick={onDelete} disabled={deleting} aria-label="Delete voice">
          {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </button>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-zinc-300">{g.summary}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {g.tone.map((t) => (
          <span key={t} className="rounded-full border border-forge-500/20 bg-forge-500/10 px-2.5 py-0.5 text-xs text-forge-300">
            {t}
          </span>
        ))}
      </div>
      <details className="mt-4 group">
        <summary className="cursor-pointer text-xs font-semibold text-zinc-400 hover:text-zinc-200">View full style guide</summary>
        <div className="mt-3 space-y-3 text-sm">
          <div>
            <p className="label">Sentence style</p>
            <p className="text-zinc-300">{g.sentenceStyle}</p>
          </div>
          <div>
            <p className="label">Formatting</p>
            <p className="text-zinc-300">{g.formatting}</p>
          </div>
          {g.vocabulary.length > 0 && (
            <div>
              <p className="label">Signature vocabulary</p>
              <p className="text-zinc-300">{g.vocabulary.join(" · ")}</p>
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="label">Do</p>
              <ul className="space-y-1">
                {g.dos.map((d) => (
                  <li key={d} className="flex gap-2 text-zinc-300">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /> {d}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label">Don&apos;t</p>
              <ul className="space-y-1">
                {g.donts.map((d) => (
                  <li key={d} className="flex gap-2 text-zinc-300">
                    <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" /> {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </details>
    </article>
  );
}

export default function VoicesPage() {
  const { usage, openPaywall } = useDashboard();
  const [voices, setVoices] = useState<BrandVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [samples, setSamples] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    createClient()
      .from("brand_voices")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setVoices((data ?? []) as BrandVoice[]);
        setLoading(false);
      });
  }, []);

  async function createVoice(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!usage.isPro) {
      openPaywall("Custom Brand Voices are part of HookForge Pro.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/voices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, samples }),
      });
      const data = (await res.json().catch(() => ({ error: "Unexpected server response." }))) as { voice: BrandVoice } | ApiError;
      if (!res.ok || "error" in data) {
        const err = data as ApiError;
        if (err.code === "PAYWALL") openPaywall(err.error);
        else setError(err.error);
        return;
      }
      setVoices((prev) => [data.voice, ...prev]);
      setName("");
      setSamples("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function deleteVoice(id: string) {
    if (!window.confirm("Delete this Brand Voice? Existing content packs are kept.")) return;
    setDeletingId(id);
    const res = await fetch(`/api/voices?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setDeletingId(null);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as Partial<ApiError>;
      setError(data.error ?? "Couldn't delete that Brand Voice.");
      return;
    }
    setVoices((prev) => prev.filter((v) => v.id !== id));
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold">
          Brand Voices
          {!usage.isPro && (
            <span className="flex items-center gap-1 rounded-full bg-forge-500/15 px-2.5 py-1 text-xs font-semibold text-forge-300">
              <Lock className="h-3 w-3" /> PRO
            </span>
          )}
        </h1>
        <p className="mt-1 text-zinc-400">Teach HookForge how you write. Every content pack will sound like you, not like AI.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <form onSubmit={createVoice} className="card relative h-fit space-y-4 overflow-hidden p-5">
          {!usage.isPro && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-ink-900/85 p-6 text-center backdrop-blur-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-forge-500 to-ember-500">
                <Mic2 className="h-6 w-6 text-white" />
              </div>
              <p className="mt-4 font-display text-lg font-semibold">Write in your own voice</p>
              <p className="mt-1 text-sm text-zinc-400">Custom Brand Voices are included in Pro.</p>
              <button type="button" className="btn-primary mt-5" onClick={() => openPaywall("Custom Brand Voices are part of HookForge Pro.")}>
                <Zap className="h-4 w-4" /> Unlock for $9.90/mo
              </button>
            </div>
          )}
          <h2 className="font-semibold">Train a new voice</h2>
          <div>
            <label className="label" htmlFor="voice-name">Voice name</label>
            <input
              id="voice-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. My founder voice"
              maxLength={80}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="samples">Writing samples</label>
            <textarea
              id="samples"
              className="input min-h-[240px] resize-y"
              value={samples}
              onChange={(e) => setSamples(e.target.value)}
              placeholder="Paste 3-5 of your best posts, emails, or threads. The more you paste, the more accurate your voice."
              maxLength={15000}
              required
            />
            <div className="mt-1 flex justify-between text-[11px]">
              <span className={samples.length >= MIN_SAMPLE ? "text-emerald-400" : "text-zinc-500"}>
                {samples.length >= MIN_SAMPLE ? "✓ Enough to analyze" : `${MIN_SAMPLE - samples.length} more characters needed`}
              </span>
              <span className="text-zinc-600">{samples.length.toLocaleString()}/15,000</span>
            </div>
          </div>
          {error && (
            <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          )}
          <button type="submit" className="btn-primary w-full" disabled={creating || samples.length < MIN_SAMPLE || !name.trim()}>
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {creating ? "Analyzing your style…" : "Analyze & save voice"}
          </button>
        </form>

        <div className="space-y-4">
          {loading ? (
            [0, 1].map((i) => <div key={i} className="card h-44 animate-pulse" />)
          ) : voices.length === 0 ? (
            <div className="card flex min-h-[300px] flex-col items-center justify-center p-10 text-center">
              <Mic2 className="h-8 w-8 text-zinc-600" />
              <p className="mt-3 font-medium">No Brand Voices yet</p>
              <p className="mt-1 max-w-sm text-sm text-zinc-500">
                Paste a few things you&apos;ve written. HookForge extracts your tone, rhythm, vocabulary and formatting habits.
              </p>
            </div>
          ) : (
            voices.map((voice) => (
              <VoiceCard key={voice.id} voice={voice} deleting={deletingId === voice.id} onDelete={() => deleteVoice(voice.id)} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
