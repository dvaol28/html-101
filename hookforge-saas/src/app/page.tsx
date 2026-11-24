"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clapperboard,
  Flame,
  Briefcase,
  Mail,
  Mic2,
  Sparkles,
  AtSign,
  Vault,
  Wand2,
  Zap,
} from "lucide-react";

// ─── Interactive demo data (runs fully in the browser, no API call) ─────────

type DemoKey = "x" | "linkedin" | "video" | "newsletter";

const DEMO_IDEAS = [
  "I grew my newsletter from 0 to 10k subscribers by posting one thread every weekday for 90 days.",
  "Most founders waste their first 6 months building features nobody asked for.",
  "Cold email isn't dead. Generic cold email is.",
];

function buildDemoOutputs(idea: string): Record<DemoKey, { label: string; lines: string[] }> {
  const topic = idea.replace(/\.$/, "");
  return {
    x: {
      label: "X Thread · Virality 87",
      lines: [
        `Hook A: Nobody tells you this, but ${topic.charAt(0).toLowerCase()}${topic.slice(1)}.`,
        "1/ Here's the exact system, step by step 👇",
        "2/ Start with one painful, specific problem. Not a niche. A problem.",
        "3/ Ship something small every single day. Consistency compounds.",
      ],
    },
    linkedin: {
      label: "LinkedIn Post",
      lines: [
        `${topic}.`,
        "Sounds simple. It isn't.",
        "Here are the 3 lessons that changed everything for me ↓",
        "What would you add? 👇",
      ],
    },
    video: {
      label: "30s Short Script",
      lines: [
        "[0-3s] HOOK — Face to camera: “Stop scrolling. This took me 90 days to learn.”",
        "[3-12s] Text overlay with the #1 lesson + quick B-roll of your desk",
        "[12-25s] Walk through the 3-step system with on-screen checkmarks",
        "[25-30s] CTA: “Follow for part 2.”",
      ],
    },
    newsletter: {
      label: "Newsletter Draft",
      lines: [
        "Subject A: The 90-day experiment that changed everything",
        "Subject B: I almost quit on day 41",
        "Subject C: 3 rules I'd follow if I started today",
        "Hey friend — quick story about what actually worked…",
      ],
    },
  };
}

const DEMO_TABS: { key: DemoKey; icon: typeof AtSign; name: string }[] = [
  { key: "x", icon: AtSign, name: "X Thread" },
  { key: "linkedin", icon: Briefcase, name: "LinkedIn" },
  { key: "video", icon: Clapperboard, name: "Short Video" },
  { key: "newsletter", icon: Mail, name: "Newsletter" },
];

function LiveDemo() {
  const [idea, setIdea] = useState(DEMO_IDEAS[0]);
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<"typing" | "forging" | "done">("typing");
  const [tab, setTab] = useState<DemoKey>("x");
  const [userEdited, setUserEdited] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const runForge = (text: string) => {
    clearTimers();
    setPhase("forging");
    timers.current.push(setTimeout(() => setPhase("done"), 1400));
    setIdea(text);
  };

  // Auto-typing intro animation (stops as soon as the visitor types).
  useEffect(() => {
    if (userEdited) return;
    clearTimers();
    setTyped("");
    setPhase("typing");
    const text = idea;
    for (let i = 1; i <= text.length; i++) {
      timers.current.push(setTimeout(() => setTyped(text.slice(0, i)), i * 22));
    }
    timers.current.push(setTimeout(() => setPhase("forging"), text.length * 22 + 300));
    timers.current.push(setTimeout(() => setPhase("done"), text.length * 22 + 1700));
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idea, userEdited]);

  const outputs = buildDemoOutputs(userEdited ? typed || idea : idea);
  const active = outputs[tab];

  return (
    <div className="card overflow-hidden shadow-2xl shadow-forge-500/10">
      <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-red-500/70" />
        <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
        <span className="h-3 w-3 rounded-full bg-green-500/70" />
        <span className="ml-3 text-xs text-zinc-500">hookforge.ai/dashboard/create</span>
      </div>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="border-b border-white/5 p-5 md:border-b-0 md:border-r">
          <label className="label">Your raw idea</label>
          <textarea
            className="input min-h-[120px] resize-none"
            value={typed}
            onChange={(e) => {
              clearTimers();
              setUserEdited(true);
              setPhase("typing");
              setTyped(e.target.value);
            }}
            placeholder="Type any idea…"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_IDEAS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setUserEdited(false);
                  setIdea(d);
                }}
                className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400 transition hover:border-forge-500/50 hover:text-zinc-100"
              >
                {d.slice(0, 34)}…
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn-primary mt-4 w-full"
            onClick={() => runForge(typed.trim().length > 5 ? typed : idea)}
            disabled={phase === "forging"}
          >
            {phase === "forging" ? (
              <>
                <Flame className="h-4 w-4 animate-pulse" /> Forging your content pack…
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" /> Forge Content Pack
              </>
            )}
          </button>
        </div>
        <div className="p-5">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {DEMO_TABS.map(({ key, icon: Icon, name }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  tab === key ? "bg-forge-500/15 text-forge-300" : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {name}
              </button>
            ))}
          </div>
          <div className="min-h-[190px] rounded-xl border border-white/5 bg-ink-800/60 p-4">
            {phase !== "done" ? (
              <div className="space-y-2.5">
                {[80, 95, 70, 88].map((w, i) => (
                  <div
                    key={i}
                    className="h-3 animate-pulse rounded bg-white/[0.06]"
                    style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }}
                  />
                ))}
                <p className="pt-2 text-xs text-zinc-500">
                  {phase === "forging" ? "Writing 4 platform-native drafts…" : "Waiting for your idea…"}
                </p>
              </div>
            ) : (
              <div key={tab + idea} className="animate-fade-up space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-forge-400">{active.label}</p>
                {active.lines.map((line) => (
                  <p key={line} className="text-sm leading-relaxed text-zinc-200">
                    {line}
                  </p>
                ))}
              </div>
            )}
          </div>
          <p className="mt-3 text-center text-xs text-zinc-500">
            Preview only. The real app writes full threads, posts, scripts and newsletters with AI.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Static content ─────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: AtSign,
    title: "X threads that hook",
    body: "Full threads with 3 A/B hook options and an honest virality score from 0 to 100.",
  },
  {
    icon: Briefcase,
    title: "LinkedIn posts that get read",
    body: "Scroll-stopping first lines, skimmable formatting, and a CTA that starts conversations.",
  },
  {
    icon: Clapperboard,
    title: "30-second video scripts",
    body: "TikTok, Reels and Shorts scripts with a 3-second hook, beat-by-beat visuals and voiceover.",
  },
  {
    icon: Mail,
    title: "Newsletter drafts",
    body: "Three subject lines to test, preview text, and a warm, skimmable body ready to send.",
  },
  {
    icon: Mic2,
    title: "Custom Brand Voices",
    body: "Paste your best posts. HookForge learns your tone so every draft sounds like you.",
  },
  {
    icon: Vault,
    title: "Content Vault & tracker",
    body: "Save, search, favorite and move every pack from draft to scheduled to published.",
  },
];

const FAQ = [
  {
    q: "What do I get for free?",
    a: "3 full content packs, no credit card required. Each pack includes an X thread, a LinkedIn post, a 30-second video script and a newsletter draft.",
  },
  {
    q: "What's included in Pro for $9.90/month?",
    a: "Unlimited content packs, custom Brand Voices trained on your writing, the Content Vault status tracker, and instant access to every new tool we ship.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Manage or cancel your subscription in one click from the billing page. You keep Pro until the end of your billing period.",
  },
  {
    q: "What can I paste in?",
    a: "A one-line idea, rough notes, a podcast or video transcript, a blog draft, or a link to an article. HookForge pulls out the best angles for you.",
  },
  {
    q: "Will it sound like AI?",
    a: "HookForge is tuned to avoid filler and clichés. Add a Brand Voice and it writes in your tone, vocabulary and formatting habits. You can edit everything inline before you post.",
  },
  {
    q: "Who owns the content?",
    a: "You do. Everything you generate is yours to publish, edit and repurpose however you like.",
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
        aria-expanded={open}
      >
        <span className="font-semibold">{q}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <p className="px-5 pb-5 text-sm leading-relaxed text-zinc-400">{a}</p>}
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className="relative overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-forge-500/20 blur-[140px]" />

      {/* Nav */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-forge-500 to-ember-500">
            <Flame className="h-4 w-4 text-white" />
          </span>
          HookForge<span className="text-forge-400">AI</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-zinc-400 md:flex">
          <a href="#demo" className="hover:text-zinc-100">Demo</a>
          <a href="#features" className="hover:text-zinc-100">Features</a>
          <a href="#pricing" className="hover:text-zinc-100">Pricing</a>
          <a href="#faq" className="hover:text-zinc-100">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost text-sm">Sign in</Link>
          <Link href="/login?mode=signup" className="btn-primary !px-4 !py-2">Start free</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-14 text-center md:pt-20">
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-forge-500/30 bg-forge-500/10 px-4 py-1.5 text-xs font-medium text-forge-300">
          <Sparkles className="h-3.5 w-3.5" /> One idea → 4 platforms in under 60 seconds
        </div>
        <h1 className="mx-auto max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl lg:text-7xl">
          Turn one idea into a <span className="gradient-text">week of viral content.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-400">
          Paste a thought, your notes, or a link. HookForge AI writes a scroll-stopping X thread, LinkedIn post,
          30-second video script and newsletter — in your voice.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/login?mode=signup" className="btn-primary px-7 py-3.5 text-base">
            Forge my first pack free <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="#demo" className="btn-secondary px-7 py-3.5 text-base">Try the live demo</a>
        </div>
        <p className="mt-4 text-xs text-zinc-500">3 free content packs · No credit card · Pro is just $9.90/month</p>
      </section>

      {/* Demo */}
      <section id="demo" className="relative z-10 mx-auto max-w-5xl scroll-mt-20 px-6 pb-24">
        <LiveDemo />
      </section>

      {/* Problem → Solution */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { stat: "4 hrs", label: "the average creator spends repurposing a single idea" },
            { stat: "45 sec", label: "for HookForge to write all four formats" },
            { stat: "$9.90", label: "per month. Less than one coffee a week." },
          ].map((s) => (
            <div key={s.stat} className="card p-6 text-center">
              <p className="font-display text-4xl font-bold gradient-text">{s.stat}</p>
              <p className="mt-2 text-sm text-zinc-400">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <h2 className="text-center font-display text-3xl font-bold md:text-4xl">How it works</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", t: "Drop in your idea", d: "A one-liner, messy notes, a transcript, or any article URL." },
            { n: "02", t: "Pick voice + audience", d: "Choose a Brand Voice and who you're writing for." },
            { n: "03", t: "Edit, copy, publish", d: "Tweak inline, copy in one click, and track it in your Vault." },
          ].map((s) => (
            <div key={s.n} className="card p-6">
              <span className="font-display text-sm font-bold text-forge-400">{s.n}</span>
              <h3 className="mt-2 text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm text-zinc-400">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-6 pb-24">
        <h2 className="text-center font-display text-3xl font-bold md:text-4xl">
          Everything you need to <span className="gradient-text">post every day</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-zinc-400">
          Built for creators, founders and marketers who'd rather ship than stare at a blank page.
        </p>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="card p-6 transition hover:border-forge-500/30">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forge-500/10 text-forge-400">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative z-10 mx-auto max-w-5xl scroll-mt-20 px-6 pb-24">
        <h2 className="text-center font-display text-3xl font-bold md:text-4xl">Simple pricing. No surprises.</h2>
        <p className="mt-4 text-center text-zinc-400">Start free. Upgrade when HookForge pays for itself — usually on day one.</p>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <h3 className="text-lg font-semibold">Free</h3>
            <p className="mt-4 font-display text-5xl font-bold">$0</p>
            <p className="mt-1 text-sm text-zinc-500">forever</p>
            <ul className="mt-8 space-y-3 text-sm">
              {["3 full content packs", "All 4 platform formats", "Inline editing & one-click copy", "No credit card required"].map((f) => (
                <li key={f} className="flex items-center gap-3 text-zinc-300">
                  <Check className="h-4 w-4 text-zinc-500" /> {f}
                </li>
              ))}
            </ul>
            <Link href="/login?mode=signup" className="btn-secondary mt-8 w-full">Start free</Link>
          </div>
          <div className="card relative border-forge-500/40 p-8 shadow-glow">
            <span className="absolute -top-3 right-6 rounded-full bg-gradient-to-r from-forge-500 to-ember-500 px-3 py-1 text-xs font-bold">
              MOST POPULAR
            </span>
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              Pro <Zap className="h-4 w-4 text-forge-400" />
            </h3>
            <p className="mt-4 font-display text-5xl font-bold">
              $9.90<span className="text-lg font-medium text-zinc-500">/month</span>
            </p>
            <p className="mt-1 text-sm text-zinc-500">Cancel anytime</p>
            <ul className="mt-8 space-y-3 text-sm">
              {[
                "Unlimited AI content packs",
                "Custom Brand Voices trained on your writing",
                "Content Vault + draft → published tracker",
                "URL & transcript import",
                "Instant access to every new tool",
              ].map((f) => (
                <li key={f} className="flex items-center gap-3 text-zinc-200">
                  <Check className="h-4 w-4 text-forge-400" /> {f}
                </li>
              ))}
            </ul>
            <Link href="/login?mode=signup&next=/dashboard/billing" className="btn-primary mt-8 w-full">
              Get Pro for $9.90/mo <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative z-10 mx-auto max-w-3xl scroll-mt-20 px-6 pb-24">
        <h2 className="text-center font-display text-3xl font-bold md:text-4xl">Frequently asked questions</h2>
        <div className="mt-10 space-y-3">
          {FAQ.map((f) => (
            <FaqItem key={f.q} {...f} />
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 mx-auto max-w-5xl px-6 pb-24">
        <div className="card relative overflow-hidden p-10 text-center md:p-14">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-forge-500/20 via-transparent to-ember-500/20" />
          <h2 className="relative font-display text-3xl font-bold md:text-5xl">Your next viral post is one idea away.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-zinc-300">
            Join creators who publish everywhere without burning out. Your first 3 packs are on us.
          </p>
          <Link href="/login?mode=signup" className="btn-primary relative mt-8 px-8 py-3.5 text-base">
            Start forging free <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/5 py-8 text-center text-xs text-zinc-500">
        © {new Date().getFullYear()} HookForge AI. Built for creators who ship.
      </footer>
    </main>
  );
}
