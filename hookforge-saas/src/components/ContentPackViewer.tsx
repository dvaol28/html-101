"use client";

import { useState } from "react";
import { Check, Clapperboard, Copy, Flame, Briefcase, Mail, Pencil, Plus, Trash2, AtSign } from "lucide-react";
import type { ContentPack } from "@/lib/types";

type Tab = "x" | "linkedin" | "video" | "newsletter";

const TABS: { key: Tab; label: string; icon: typeof AtSign }[] = [
  { key: "x", label: "X Thread", icon: AtSign },
  { key: "linkedin", label: "LinkedIn", icon: Briefcase },
  { key: "video", label: "Short Script", icon: Clapperboard },
  { key: "newsletter", label: "Newsletter", icon: Mail },
];

interface ContentPackViewerProps {
  pack: ContentPack;
  /** When provided, inline editing is enabled and every change is reported. */
  onChange?: (pack: ContentPack) => void;
}

export function packToPlainText(pack: ContentPack, tab: Tab): string {
  switch (tab) {
    case "x":
      return pack.twitter.tweets.map((t, i) => `${i + 1}/ ${t}`).join("\n\n");
    case "linkedin":
      return [pack.linkedin.hook, pack.linkedin.body, pack.linkedin.cta].filter(Boolean).join("\n\n");
    case "video":
      return [
        `HOOK: ${pack.shortScript.hook}`,
        ...pack.shortScript.scenes.map((s, i) => `BEAT ${i + 1}\nVisual: ${s.visual}\nVoiceover: ${s.voiceover}`),
        `CTA: ${pack.shortScript.cta}`,
      ].join("\n\n");
    case "newsletter":
      return `Subject: ${pack.newsletter.subjectLines[0] ?? ""}\nPreview: ${pack.newsletter.previewText}\n\n${pack.newsletter.body}`;
  }
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

function AutoTextarea({
  value,
  onChange,
  className = "",
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
}) {
  return (
    <textarea
      value={value}
      placeholder={placeholder}
      onChange={(e) => {
        onChange(e.target.value);
        e.target.style.height = "auto";
        e.target.style.height = `${e.target.scrollHeight}px`;
      }}
      ref={(el) => {
        if (el) {
          el.style.height = "auto";
          el.style.height = `${el.scrollHeight}px`;
        }
      }}
      className={`input resize-none overflow-hidden leading-relaxed ${className}`}
      rows={1}
    />
  );
}

function ViralityMeter({ score, reason }: { score: number; reason: string }) {
  const color = score >= 75 ? "from-forge-500 to-ember-500" : score >= 50 ? "from-amber-500 to-forge-500" : "from-zinc-500 to-zinc-400";
  return (
    <div className="rounded-xl border border-white/5 bg-ink-800/60 p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Flame className="h-3.5 w-3.5 text-forge-400" /> Virality score
        </span>
        <span className="font-display text-2xl font-bold">{score}<span className="text-sm text-zinc-500">/100</span></span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/5">
        <div className={`h-full rounded-full bg-gradient-to-r ${color} transition-all`} style={{ width: `${score}%` }} />
      </div>
      {reason && <p className="mt-2 text-xs text-zinc-400">{reason}</p>}
    </div>
  );
}

export default function ContentPackViewer({ pack, onChange }: ContentPackViewerProps) {
  const [tab, setTab] = useState<Tab>("x");
  const [editing, setEditing] = useState(false);
  const editable = Boolean(onChange) && editing;

  const update = (next: ContentPack) => onChange?.(next);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                tab === key ? "bg-forge-500/15 text-forge-300" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {onChange && (
            <button type="button" className={`btn-ghost ${editing ? "text-forge-300" : ""}`} onClick={() => setEditing((v) => !v)}>
              <Pencil className="h-3.5 w-3.5" /> {editing ? "Done editing" : "Edit"}
            </button>
          )}
          <CopyButton text={packToPlainText(pack, tab)} label="Copy all" />
        </div>
      </div>

      <div className="space-y-4 p-5">
        {tab === "x" && (
          <>
            <ViralityMeter score={pack.twitter.viralityScore} reason={pack.twitter.viralityReason} />
            <div>
              <p className="label">A/B hook options</p>
              <div className="grid gap-2 md:grid-cols-3">
                {pack.twitter.hooks.map((hook, i) => (
                  <div key={i} className="rounded-xl border border-white/5 bg-ink-800/60 p-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-forge-400">Hook {String.fromCharCode(65 + i)}</span>
                      <CopyButton text={hook} />
                    </div>
                    {editable ? (
                      <AutoTextarea
                        value={hook}
                        onChange={(v) => {
                          const hooks = [...pack.twitter.hooks];
                          hooks[i] = v;
                          update({ ...pack, twitter: { ...pack.twitter, hooks } });
                        }}
                      />
                    ) : (
                      <p className="text-sm leading-relaxed text-zinc-200">{hook}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="label">Thread ({pack.twitter.tweets.length} tweets)</p>
              <div className="space-y-2">
                {pack.twitter.tweets.map((tweet, i) => (
                  <div key={i} className="group rounded-xl border border-white/5 bg-ink-800/40 p-4">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-500">
                        {i + 1}/{pack.twitter.tweets.length}
                        <span className={`ml-2 ${tweet.length > 280 ? "text-red-400" : "text-zinc-600"}`}>{tweet.length}/280</span>
                      </span>
                      <div className="flex items-center opacity-70 group-hover:opacity-100">
                        {editable && pack.twitter.tweets.length > 1 && (
                          <button
                            type="button"
                            className="btn-ghost hover:text-red-400"
                            onClick={() =>
                              update({ ...pack, twitter: { ...pack.twitter, tweets: pack.twitter.tweets.filter((_, j) => j !== i) } })
                            }
                            aria-label="Remove tweet"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <CopyButton text={tweet} />
                      </div>
                    </div>
                    {editable ? (
                      <AutoTextarea
                        value={tweet}
                        onChange={(v) => {
                          const tweets = [...pack.twitter.tweets];
                          tweets[i] = v;
                          update({ ...pack, twitter: { ...pack.twitter, tweets } });
                        }}
                      />
                    ) : (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{tweet}</p>
                    )}
                  </div>
                ))}
                {editable && (
                  <button
                    type="button"
                    className="btn-ghost w-full border border-dashed border-white/10 py-2.5"
                    onClick={() => update({ ...pack, twitter: { ...pack.twitter, tweets: [...pack.twitter.tweets, ""] } })}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add tweet
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {tab === "linkedin" && (
          <div className="space-y-4">
            {(["hook", "body", "cta"] as const).map((field) => (
              <div key={field}>
                <div className="mb-1 flex items-center justify-between">
                  <p className="label !mb-0">{field === "cta" ? "Call to action" : field}</p>
                  <CopyButton text={pack.linkedin[field]} />
                </div>
                {editable ? (
                  <AutoTextarea
                    value={pack.linkedin[field]}
                    onChange={(v) => update({ ...pack, linkedin: { ...pack.linkedin, [field]: v } })}
                  />
                ) : (
                  <p
                    className={`whitespace-pre-wrap rounded-xl border border-white/5 bg-ink-800/40 p-4 text-sm leading-relaxed ${
                      field === "hook" ? "font-semibold text-zinc-100" : "text-zinc-200"
                    }`}
                  >
                    {pack.linkedin[field]}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "video" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-forge-500/20 bg-forge-500/5 p-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-forge-400">Hook · 0–3s</span>
                <CopyButton text={pack.shortScript.hook} />
              </div>
              {editable ? (
                <AutoTextarea value={pack.shortScript.hook} onChange={(v) => update({ ...pack, shortScript: { ...pack.shortScript, hook: v } })} />
              ) : (
                <p className="text-sm font-semibold leading-relaxed text-zinc-100">“{pack.shortScript.hook}”</p>
              )}
            </div>
            {pack.shortScript.scenes.map((scene, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-white/5 bg-ink-800/40 p-4 md:grid-cols-2">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">Beat {i + 1} · Visual</p>
                  {editable ? (
                    <AutoTextarea
                      value={scene.visual}
                      onChange={(v) => {
                        const scenes = [...pack.shortScript.scenes];
                        scenes[i] = { ...scene, visual: v };
                        update({ ...pack, shortScript: { ...pack.shortScript, scenes } });
                      }}
                    />
                  ) : (
                    <p className="text-sm italic leading-relaxed text-zinc-400">{scene.visual}</p>
                  )}
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">Voiceover</p>
                  {editable ? (
                    <AutoTextarea
                      value={scene.voiceover}
                      onChange={(v) => {
                        const scenes = [...pack.shortScript.scenes];
                        scenes[i] = { ...scene, voiceover: v };
                        update({ ...pack, shortScript: { ...pack.shortScript, scenes } });
                      }}
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-zinc-200">{scene.voiceover}</p>
                  )}
                </div>
              </div>
            ))}
            <div className="rounded-xl border border-white/5 bg-ink-800/40 p-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-zinc-500">Call to action</p>
              {editable ? (
                <AutoTextarea value={pack.shortScript.cta} onChange={(v) => update({ ...pack, shortScript: { ...pack.shortScript, cta: v } })} />
              ) : (
                <p className="text-sm leading-relaxed text-zinc-200">{pack.shortScript.cta}</p>
              )}
            </div>
          </div>
        )}

        {tab === "newsletter" && (
          <div className="space-y-4">
            <div>
              <p className="label">Subject line options</p>
              <div className="space-y-2">
                {pack.newsletter.subjectLines.map((subject, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-xl border border-white/5 bg-ink-800/40 px-4 py-3">
                    <span className="text-xs font-bold text-forge-400">{String.fromCharCode(65 + i)}</span>
                    {editable ? (
                      <input
                        className="input !py-1.5"
                        value={subject}
                        onChange={(e) => {
                          const subjectLines = [...pack.newsletter.subjectLines];
                          subjectLines[i] = e.target.value;
                          update({ ...pack, newsletter: { ...pack.newsletter, subjectLines } });
                        }}
                      />
                    ) : (
                      <p className="flex-1 text-sm font-medium text-zinc-100">{subject}</p>
                    )}
                    <CopyButton text={subject} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="label">Preview text</p>
              {editable ? (
                <input
                  className="input"
                  value={pack.newsletter.previewText}
                  onChange={(e) => update({ ...pack, newsletter: { ...pack.newsletter, previewText: e.target.value } })}
                />
              ) : (
                <p className="text-sm text-zinc-400">{pack.newsletter.previewText}</p>
              )}
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="label !mb-0">Body</p>
                <CopyButton text={pack.newsletter.body} />
              </div>
              {editable ? (
                <AutoTextarea value={pack.newsletter.body} onChange={(v) => update({ ...pack, newsletter: { ...pack.newsletter, body: v } })} />
              ) : (
                <p className="whitespace-pre-wrap rounded-xl border border-white/5 bg-ink-800/40 p-5 text-sm leading-relaxed text-zinc-200">
                  {pack.newsletter.body}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
