"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Heart,
  Link2,
  Lightbulb,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Sparkles,
  Wand2,
} from "lucide-react";
import ContentPackViewer from "@/components/ContentPackViewer";
import { useDashboard } from "@/components/DashboardShell";
import { createClient } from "@/lib/supabase/client";
import { STATUS_STYLES } from "@/lib/format";
import {
  GENERATION_STATUSES,
  type ApiError,
  type BrandVoice,
  type ContentPack,
  type Generation,
  type GenerationStatus,
  type InputType,
  type UsageInfo,
} from "@/lib/types";

const INPUT_TYPES: { key: InputType; label: string; icon: typeof Lightbulb; placeholder: string }[] = [
  {
    key: "idea",
    label: "Raw idea",
    icon: Lightbulb,
    placeholder: "e.g. Most founders waste their first 6 months building features nobody asked for. Here's how to validate in 2 weeks instead.",
  },
  {
    key: "notes",
    label: "Notes / transcript",
    icon: FileText,
    placeholder: "Paste your notes, a blog draft, a podcast transcript, or a video script…",
  },
  { key: "url", label: "Article URL", icon: Link2, placeholder: "https://example.com/your-article" },
];

const FORGE_STEPS = [
  "Reading your source…",
  "Finding the strongest angles…",
  "Writing your X thread & hooks…",
  "Drafting LinkedIn post…",
  "Scripting your 30-second video…",
  "Polishing the newsletter…",
];

function ForgingState() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, FORGE_STEPS.length - 1)), 4500);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="card flex flex-col items-center justify-center p-12 text-center">
      <div className="relative">
        <div className="absolute inset-0 animate-ping rounded-full bg-forge-500/30" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-forge-500 to-ember-500">
          <Wand2 className="h-6 w-6 text-white" />
        </div>
      </div>
      <p className="mt-6 font-display text-lg font-semibold">Forging your content pack</p>
      <ul className="mt-5 space-y-2 text-left text-sm">
        {FORGE_STEPS.map((label, i) => (
          <li key={label} className={`flex items-center gap-2 ${i <= step ? "text-zinc-200" : "text-zinc-600"}`}>
            {i < step ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : i === step ? (
              <Loader2 className="h-4 w-4 animate-spin text-forge-400" />
            ) : (
              <span className="h-4 w-4 rounded-full border border-zinc-700" />
            )}
            {label}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-zinc-500">This usually takes 20–60 seconds.</p>
    </div>
  );
}

function CreateStudio() {
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("id");
  const { usage, setUsage, openPaywall } = useDashboard();

  const [inputType, setInputType] = useState<InputType>("idea");
  const [input, setInput] = useState("");
  const [audience, setAudience] = useState("");
  const [voiceId, setVoiceId] = useState<string>("");
  const [voices, setVoices] = useState<Pick<BrandVoice, "id" | "name">[]>([]);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generation, setGeneration] = useState<Generation | null>(null);
  const [draft, setDraft] = useState<ContentPack | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(Boolean(openId));

  const dirty = useMemo(
    () => Boolean(generation && draft && JSON.stringify(generation.content) !== JSON.stringify(draft)),
    [generation, draft],
  );

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("brand_voices")
      .select("id, name")
      .order("created_at", { ascending: false })
      .then(({ data }) => setVoices((data ?? []) as Pick<BrandVoice, "id" | "name">[]));
  }, []);

  useEffect(() => {
    if (!openId) {
      setLoadingExisting(false);
      return;
    }
    setLoadingExisting(true);
    createClient()
      .from("generations")
      .select("*")
      .eq("id", openId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const g = data as Generation;
          setGeneration(g);
          setDraft(g.content);
          setInputType(g.input_type);
          setInput(g.input_text);
          setAudience(g.audience ?? "");
          setVoiceId(g.voice_id ?? "");
        } else {
          setError("That content pack couldn't be found.");
        }
        setLoadingExisting(false);
      });
  }, [openId]);

  const outOfCredits = !usage.isPro && (usage.remainingCredits ?? 0) <= 0;

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (outOfCredits) {
      openPaywall(`You've used all ${usage.freeLimit} free content packs. Upgrade to keep forging.`);
      return;
    }
    if (voiceId && !usage.isPro) {
      openPaywall("Custom Brand Voices are part of HookForge Pro.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputType, input, audience, voiceId: voiceId || null }),
      });
      const data = (await res.json().catch(() => ({ error: "Unexpected server response." }))) as
        | { generation: Generation; usage: UsageInfo }
        | ApiError;
      if (!res.ok || "error" in data) {
        const err = data as ApiError;
        if (err.code === "PAYWALL") openPaywall(err.error);
        else setError(err.error);
        return;
      }
      setGeneration(data.generation);
      setDraft(data.generation.content);
      setUsage(data.usage);
      setSavedAt(Date.now());
      router.replace(`/dashboard/create?id=${data.generation.id}`, { scroll: false });
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function patch(update: Partial<Pick<Generation, "status" | "is_favorite" | "content">>) {
    if (!generation) return false;
    const res = await fetch(`/api/generations/${generation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
    });
    const data = (await res.json().catch(() => ({ error: "Unexpected server response." }))) as { generation: Generation } | ApiError;
    if (!res.ok || "error" in data) {
      const err = data as ApiError;
      if (err.code === "PAYWALL") openPaywall(err.error);
      else setError(err.error);
      return false;
    }
    setGeneration(data.generation);
    return true;
  }

  async function saveEdits() {
    if (!draft) return;
    setSaving(true);
    setError(null);
    const ok = await patch({ content: draft });
    if (ok) setSavedAt(Date.now());
    setSaving(false);
  }

  function startOver() {
    setGeneration(null);
    setDraft(null);
    setInput("");
    setSavedAt(null);
    setError(null);
    router.replace("/dashboard/create", { scroll: false });
  }

  const active = INPUT_TYPES.find((t) => t.key === inputType)!;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Content Atomizer Studio</h1>
          <p className="mt-1 text-zinc-400">One idea in. Four platform-native drafts out.</p>
        </div>
        {generation && (
          <button type="button" className="btn-secondary" onClick={startOver}>
            <RotateCcw className="h-4 w-4" /> New pack
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* Input panel */}
        <form onSubmit={generate} className="card h-fit space-y-5 p-5 lg:sticky lg:top-24">
          <div>
            <span className="label">Source</span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-ink-800 p-1">
              {INPUT_TYPES.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setInputType(key)}
                  className={`flex flex-col items-center gap-1 rounded-lg px-2 py-2 text-[11px] font-medium transition ${
                    inputType === key ? "bg-ink-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="source">
              {inputType === "url" ? "Link" : "Your content"}
            </label>
            {inputType === "url" ? (
              <input
                id="source"
                type="url"
                required
                className="input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={active.placeholder}
              />
            ) : (
              <textarea
                id="source"
                required
                minLength={10}
                className={`input resize-y ${inputType === "notes" ? "min-h-[220px]" : "min-h-[140px]"}`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={active.placeholder}
                maxLength={20000}
              />
            )}
            {inputType !== "url" && <p className="mt-1 text-right text-[11px] text-zinc-600">{input.length.toLocaleString()}/20,000</p>}
          </div>

          <div>
            <label className="label" htmlFor="audience">Target audience <span className="normal-case text-zinc-600">(optional)</span></label>
            <input
              id="audience"
              className="input"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. early-stage SaaS founders"
              maxLength={200}
            />
          </div>

          <div>
            <label className="label flex items-center gap-1.5" htmlFor="voice">
              Brand voice {!usage.isPro && <Lock className="h-3 w-3 text-forge-400" />}
            </label>
            <select
              id="voice"
              className="input"
              value={voiceId}
              onChange={(e) => {
                if (e.target.value && !usage.isPro) {
                  openPaywall("Custom Brand Voices are part of HookForge Pro.");
                  return;
                }
                setVoiceId(e.target.value);
              }}
            >
              <option value="">Default — confident &amp; conversational</option>
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            {voices.length === 0 && (
              <p className="mt-1.5 text-xs text-zinc-500">
                <Link href="/dashboard/voices" className="text-forge-400 hover:underline">Train a Brand Voice</Link> so every draft sounds like you.
              </p>
            )}
          </div>

          {error && (
            <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full py-3" disabled={generating || input.trim().length < 10}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {generating ? "Forging…" : generation ? "Regenerate as new pack" : "Forge content pack"}
          </button>
          {!usage.isPro && (
            <p className="text-center text-xs text-zinc-500">
              {outOfCredits ? (
                <button type="button" className="font-semibold text-forge-400" onClick={() => openPaywall()}>
                  Out of free credits — go Pro for $9.90/mo
                </button>
              ) : (
                `Uses 1 of your ${usage.remainingCredits ?? 0} remaining free credits`
              )}
            </p>
          )}
        </form>

        {/* Output panel */}
        <div className="min-w-0 space-y-4">
          {generating ? (
            <ForgingState />
          ) : loadingExisting ? (
            <div className="card h-96 animate-pulse" />
          ) : generation && draft ? (
            <>
              <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold">{generation.title}</p>
                  <p className="text-xs text-zinc-500">
                    {dirty ? (
                      <span className="text-amber-300">Unsaved changes</span>
                    ) : savedAt ? (
                      <span className="text-emerald-400">✓ Saved to your Content Vault</span>
                    ) : (
                      "Saved in your Content Vault"
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => patch({ is_favorite: !generation.is_favorite })}
                    aria-label="Toggle favorite"
                  >
                    <Heart className={`h-4 w-4 ${generation.is_favorite ? "fill-ember-500 text-ember-500" : ""}`} />
                  </button>
                  <select
                    className={`rounded-lg border bg-transparent px-2.5 py-1.5 text-xs font-medium outline-none ${STATUS_STYLES[generation.status].className}`}
                    value={generation.status}
                    onChange={(e) => patch({ status: e.target.value as GenerationStatus })}
                  >
                    {GENERATION_STATUSES.map((s) => (
                      <option key={s} value={s} className="bg-ink-900 text-zinc-100">
                        {STATUS_STYLES[s].label}
                        {!usage.isPro && s !== generation.status ? " (Pro)" : ""}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary !px-4 !py-2" disabled={!dirty || saving} onClick={saveEdits}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save
                  </button>
                </div>
              </div>
              <ContentPackViewer pack={draft} onChange={setDraft} />
            </>
          ) : (
            <div className="card flex min-h-[420px] flex-col items-center justify-center p-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forge-500/10">
                <Wand2 className="h-7 w-7 text-forge-400" />
              </div>
              <h2 className="mt-5 font-display text-xl font-semibold">Your content pack will appear here</h2>
              <p className="mt-2 max-w-md text-sm text-zinc-400">
                Drop an idea on the left. You&apos;ll get an X thread with 3 hooks and a virality score, a LinkedIn post, a
                30-second video script and a newsletter draft.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<div className="card mx-auto h-96 max-w-7xl animate-pulse" />}>
      <CreateStudio />
    </Suspense>
  );
}
