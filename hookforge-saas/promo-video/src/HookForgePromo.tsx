import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";

// ═══════════════════════════════════════════════════════════════════════════
// HookForge AI · 22s vertical promo (1080×1920 · 60fps)
// Edit is cut to the voiceover (public/voiceover.wav, ElevenLabs, starts at VO_OFFSET).
// Music: Epidemic Sound edit re-cut by scripts/fit-music.py (drop on the reveal).
// SFX: scripts/make-soundtrack.py, timed to the same marks.
// ═══════════════════════════════════════════════════════════════════════════

export const PROMO_FPS = 60;
export const PROMO_DURATION_IN_FRAMES = 22 * PROMO_FPS;

const S = (sec: number) => Math.round(sec * PROMO_FPS);
const VO_OFFSET = 18; // 0.3s

// ─── Edit marks (seconds in the final video, measured from the voiceover) ──
const M = {
  reveal: 3.4, // "Meet HookForge AI"
  create: 5.45, // "Drop in any idea"
  typeStart: 5.55,
  typeEnd: 6.9,
  tap: 7.0, // "and in seconds"
  results: 7.55,
  cards: [7.62, 9.25, 10.38, 11.64], // X thread · LinkedIn · video script · newsletter
  voice: 12.9, // "All in your voice"
  voicePunch: 14.0,
  price: 14.7, // "Unlimited"
  priceSlam: 16.25, // "nine ninety"
  cta: 17.55, // "Start free today"
  ctaTap: 18.4,
  endLogo: 20.0,
};

// Caption phrases (seconds) — words are spread inside each window by length.
const PHRASES: { start: number; end: number; text: string }[] = [
  { start: 5.55, end: 6.83, text: "Drop in any idea," },
  { start: 6.98, end: 7.51, text: "and in seconds" },
  { start: 7.58, end: 9.02, text: "you get an X thread," },
  { start: 9.21, end: 10.19, text: "a LinkedIn post," },
  { start: 10.34, end: 11.44, text: "a short video script," },
  { start: 11.6, end: 12.62, text: "and a newsletter." },
  { start: 13.04, end: 14.47, text: "All in your voice." },
];
const KEYWORDS = new Set(["idea,", "seconds", "X", "thread,", "LinkedIn", "video", "script,", "newsletter.", "voice."]);

// Voiceover activity windows (for music ducking).
const VO_WINDOWS: [number, number][] = [
  [0.3, 3.25], [3.72, 5.17], [5.55, 12.62], [13.04, 14.47], [14.8, 17.31], [17.69, 19.02],
];

// ─── Brand ────────────────────────────────────────────────────────────────
const { fontFamily: inter } = loadInter("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] });
const { fontFamily: display } = loadSpaceGrotesk("normal", { weights: ["500", "700"], subsets: ["latin"] });

const C = {
  bg: "#07070B",
  panel: "#0E0E16",
  panel2: "#15151F",
  line: "rgba(255,255,255,0.09)",
  text: "#F4F4F5",
  muted: "#A1A1AA",
  dim: "#71717A",
  forge: "#FF7A1A",
  forgeLight: "#FFC48A",
  ember: "#EC4899",
  green: "#34D399",
};
const GRAD = `linear-gradient(90deg, ${C.forge}, ${C.ember})`;
const gradText: React.CSSProperties = {
  backgroundImage: `linear-gradient(90deg, ${C.forgeLight}, ${C.forge} 45%, #F472B6)`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

// ─── Motion helpers (curves follow the craft guide) ───────────────────────
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const P3_OUT = Easing.bezier(0.215, 0.61, 0.355, 1);
const P2_OUT = Easing.bezier(0.25, 0.46, 0.45, 0.94);
const P3_IN = Easing.bezier(0.55, 0.055, 0.675, 0.19);
const P4_IN = Easing.bezier(0.895, 0.03, 0.685, 0.22);
const IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

const k = (f: number, a: number, b: number, from: number, to: number, ease = EXPO_OUT) =>
  interpolate(f, [a, b], [from, to], { ...CL, easing: ease });

const sp = (f: number, at: number, damping = 14, stiffness = 140) =>
  spring({ frame: f - at, fps: PROMO_FPS, config: { damping, stiffness, mass: 0.9 } });

/** Entrance: ~0.5s ease-out on position/scale, opacity + focus faster. */
function enter(f: number, at: number, dist = 60, dur = 30): React.CSSProperties {
  const p = k(f, at, at + dur, 0, 1, EXPO_OUT);
  const o = k(f, at, at + dur * 0.4, 0, 1, EXPO_OUT);
  return {
    opacity: o,
    transform: `translateY(${(1 - p) * dist}px) scale(${0.6 + 0.4 * p})`,
    filter: `blur(${(1 - o) * 12}px)`,
  };
}

/** Exit: ~0.25s power3.in, one movement (shrink + blur + fade). */
function exitStyle(f: number, at: number, dur = 15): React.CSSProperties {
  const p = k(f, at, at + dur, 0, 1, P3_IN);
  return { opacity: 1 - p, transform: `scale(${1 - 0.25 * p})`, filter: `blur(${p * 14}px)` };
}

// ═══════════════════════════════════════════════════════════════════════════
// Global layers
// ═══════════════════════════════════════════════════════════════════════════

const Backdrop: React.FC<{ f: number }> = ({ f }) => {
  const drift = Math.sin(f / 110) * 70;
  const hue = f < S(M.reveal) ? 0.6 : 1;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
          backgroundPosition: `0px ${f * 0.5}px`,
          maskImage: "radial-gradient(ellipse at 50% 40%, black 15%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 40%, black 15%, transparent 70%)",
        }}
      />
      <div style={{ position: "absolute", width: 1400, height: 1400, left: -160 + drift, top: -620, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,122,26,${0.42 * hue}) 0%, transparent 62%)`, filter: "blur(30px)" }} />
      <div style={{ position: "absolute", width: 1200, height: 1200, right: -560 - drift, bottom: -480, borderRadius: "50%", background: `radial-gradient(circle, rgba(236,72,153,${0.3 * hue}) 0%, transparent 62%)`, filter: "blur(30px)" }} />
    </AbsoluteFill>
  );
};

/** Film grain + vignette + light leak that sweeps on each cut. */
const Finish: React.FC<{ f: number }> = ({ f }) => {
  const cuts = [S(M.reveal), S(M.results), S(M.price), S(M.cta)];
  const leak = Math.max(...cuts.map((c) => (f >= c - 4 && f < c + 40 ? Math.sin(((f - c + 4) / 44) * Math.PI) : 0)));
  const flash = Math.max(...cuts.map((c) => (f >= c && f < c + 8 ? 1 - (f - c) / 8 : 0)));
  const seed = f % 8;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.65) 100%)" }} />
      <AbsoluteFill style={{ opacity: leak * 0.55, mixBlendMode: "screen", background: `radial-gradient(ellipse at ${20 + leak * 60}% 20%, rgba(255,150,60,0.9) 0%, transparent 45%), radial-gradient(ellipse at 90% ${80 - leak * 30}%, rgba(236,72,153,0.7) 0%, transparent 40%)` }} />
      <AbsoluteFill style={{ background: "#FFE7D1", opacity: flash * 0.55, mixBlendMode: "screen" }} />
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, opacity: 0.07, mixBlendMode: "overlay" }}>
        <filter id={`grain${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
      </svg>
      {/* social-style progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, height: 8, width: `${(f / PROMO_DURATION_IN_FRAMES) * 100}%`, background: GRAD, boxShadow: "0 0 18px rgba(255,122,26,0.8)" }} />
    </AbsoluteFill>
  );
};

/** Word-timed captions: words land when spoken, line recenters, keyword highlighted. */
const Captions: React.FC<{ f: number }> = ({ f }) => {
  const t = f / PROMO_FPS;
  const idx = PHRASES.findIndex((p, i) => t >= p.start - 0.05 && t < (PHRASES[i + 1]?.start ?? p.end + 0.9) - 0.05);
  if (idx < 0 || f >= S(M.price) - 6) return null;
  const p = PHRASES[idx];
  const words = p.text.split(" ");
  const weights = words.map((w) => w.length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  const times = words.map((_, i) => {
    const start = p.start + ((p.end - p.start) * acc) / total;
    acc += weights[i];
    return start;
  });
  const visible = times.filter((wt) => t >= wt - 0.02).length;
  const phraseIn = sp(f, S(p.start), 16, 200);
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1570, display: "flex", justifyContent: "center" }}>
    <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 22px", padding: "14px 34px 18px", borderRadius: 34, background: "rgba(8,8,14,0.62)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,0.06)", boxShadow: "0 20px 60px rgba(0,0,0,0.5)", opacity: Math.min(1, phraseIn * 1.5), transform: `scale(${0.9 + 0.1 * phraseIn})` }}>
      {words.slice(0, Math.max(visible, 1)).map((w, i) => {
        const wp = sp(f, S(times[i]), 12, 260);
        const active = i === visible - 1;
        const key = KEYWORDS.has(w);
        return (
          <span
            key={`${idx}-${i}`}
            style={{
              fontFamily: inter,
              fontWeight: 800,
              fontSize: 74,
              letterSpacing: -1.5,
              lineHeight: 1.15,
              color: key ? "transparent" : "white",
              ...(key ? gradText : {}),
              textShadow: key ? "none" : "0 4px 24px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)",
              filter: key ? "drop-shadow(0 4px 18px rgba(0,0,0,0.8))" : undefined,
              opacity: Math.min(1, wp * 1.4),
              display: "inline-block",
              transform: `translateY(${(1 - wp) * 26}px) scale(${active ? 1 + 0.06 * (1 - Math.min(1, (t - times[i]) * 4)) : 1})`,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// Phone + app screens
// ═══════════════════════════════════════════════════════════════════════════

const PHONE_W = 560;
const PHONE_H = 1180;
const SCREEN_W = 528;
const SCREEN_H = 1148;

const Logo: React.FC<{ size: number; glow?: number }> = ({ size, glow = 0.55 }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.27, background: `linear-gradient(135deg, ${C.forge}, ${C.ember})`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 ${size * 0.7}px rgba(255,122,26,${glow})`, flexShrink: 0 }}>
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

const StatusBar: React.FC = () => (
  <div style={{ height: 74, display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 46px 10px", fontFamily: inter, fontWeight: 600, fontSize: 24, color: "white" }}>
    <span>9:41</span>
    <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <svg width="30" height="20" viewBox="0 0 30 20">{[0, 1, 2, 3].map((i) => <rect key={i} x={i * 8} y={14 - i * 4} width="5" height={6 + i * 4} rx="1.5" fill="white" />)}</svg>
      <svg width="44" height="22" viewBox="0 0 44 22"><rect x="1" y="1" width="38" height="20" rx="6" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="2" /><rect x="4" y="4" width="30" height="14" rx="3.5" fill="white" /><rect x="41" y="7" width="3" height="8" rx="1.5" fill="white" fillOpacity="0.5" /></svg>
    </span>
  </div>
);

const Phone: React.FC<{ children: React.ReactNode; glare: number; style?: React.CSSProperties }> = ({ children, glare, style }) => (
  <div style={{ width: PHONE_W, height: PHONE_H, borderRadius: 100, padding: 16, position: "relative", background: "linear-gradient(145deg, #4a4a58 0%, #1d1d26 30%, #0c0c12 70%, #3a3a46 100%)", boxShadow: "0 80px 160px -30px rgba(0,0,0,0.9), 0 0 0 2px rgba(255,255,255,0.08) inset, 0 0 120px rgba(255,122,26,0.18)", ...style }}>
    {[{ top: 230, h: 70 }, { top: 330, h: 120 }, { top: 470, h: 120 }].map((b, i) => (
      <div key={i} style={{ position: "absolute", left: -6, top: b.top, width: 7, height: b.h, borderRadius: 4, background: "#2a2a34" }} />
    ))}
    <div style={{ position: "absolute", right: -6, top: 380, width: 7, height: 180, borderRadius: 4, background: "#2a2a34" }} />
    <div style={{ width: SCREEN_W, height: SCREEN_H, borderRadius: 84, overflow: "hidden", position: "relative", background: C.bg }}>
      {children}
      <div style={{ position: "absolute", top: 20, left: "50%", marginLeft: -78, width: 156, height: 46, borderRadius: 23, background: "black", zIndex: 20 }} />
      <div style={{ position: "absolute", inset: 0, zIndex: 30, pointerEvents: "none", background: `linear-gradient(115deg, transparent ${glare - 18}%, rgba(255,255,255,0.16) ${glare}%, transparent ${glare + 14}%)` }} />
    </div>
  </div>
);

const Chip: React.FC<{ children: React.ReactNode; on?: boolean; style?: React.CSSProperties }> = ({ children, on, style }) => (
  <span style={{ fontFamily: inter, fontSize: 22, fontWeight: 600, padding: "10px 18px", borderRadius: 999, color: on ? "white" : C.forgeLight, background: on ? GRAD : "rgba(255,122,26,0.12)", border: on ? "none" : "1.5px solid rgba(255,122,26,0.3)", whiteSpace: "nowrap", ...style }}>
    {children}
  </span>
);

const IDEA = "Stop building what nobody wants.";
const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

const CreateScreen: React.FC<{ f: number }> = ({ f }) => {
  const chars = Math.floor(k(f, S(M.typeStart), S(M.typeEnd), 0, IDEA.length, (x) => x));
  const typed = IDEA.slice(0, chars);
  const last = typed.slice(-1).toUpperCase();
  const typing = f >= S(M.typeStart) && f < S(M.typeEnd);
  const tapF = S(M.tap);
  const pressed = f >= tapF && f < tapF + 7 ? 0.94 : 1;
  const forging = f >= tapF;
  const prog = k(f, tapF + 2, S(M.results) - 2, 0, 100, P2_OUT);
  const kbY = forging ? k(f, tapF, tapF + 18, 0, 420, P3_IN) : k(f, S(M.create), S(M.create) + 20, 420, 0);
  const ripple = k(f, tapF, tapF + 30, 0, 1, P2_OUT);
  // touch indicator: arcs in from the keyboard to the button
  const tp = k(f, tapF - 24, tapF, 0, 1, IN_OUT);
  const tx = 380 - 90 * tp;
  const ty = 980 - 365 * tp - Math.sin(tp * Math.PI) * 120;
  const touchO = k(f, tapF - 26, tapF - 18, 0, 1) * (1 - k(f, tapF + 12, tapF + 22, 0, 1));

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: inter }}>
      <StatusBar />
      <div style={{ padding: "18px 36px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: display, fontSize: 40, fontWeight: 700, color: C.text }}>New pack</span>
          <Chip>2/3 free</Chip>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginTop: 26, background: C.panel2, borderRadius: 18, padding: 6 }}>
          {["Idea", "Notes", "URL"].map((l, i) => (
            <div key={l} style={{ textAlign: "center", padding: "12px 0", borderRadius: 13, fontSize: 22, fontWeight: 600, color: i === 0 ? "white" : C.dim, background: i === 0 ? "#2A2A3D" : "transparent" }}>{l}</div>
          ))}
        </div>
        <div style={{ marginTop: 22, fontSize: 18, fontWeight: 700, letterSpacing: 1.5, color: C.muted }}>YOUR RAW IDEA</div>
        <div style={{ marginTop: 12, minHeight: 190, borderRadius: 24, background: C.panel2, border: `2px solid ${typing ? "rgba(255,122,26,0.6)" : C.line}`, padding: 24, fontSize: 36, lineHeight: 1.3, fontWeight: 600, color: C.text, boxShadow: typing ? "0 0 0 6px rgba(255,122,26,0.12)" : "none" }}>
          {typed.split("").map((ch, i) => {
            const age = chars - i;
            return <span key={i} style={{ opacity: Math.min(1, 0.35 + age * 0.35), filter: `blur(${Math.max(0, 2 - age)}px)` }}>{ch}</span>;
          })}
          {!forging && <span style={{ display: "inline-block", width: 3, height: 40, marginLeft: 2, verticalAlign: -6, background: C.forge, opacity: Math.floor(f / 16) % 2 === 0 || typing ? 1 : 0 }} />}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <Chip>🎯 SaaS founders</Chip>
          <Chip>🎙 My voice</Chip>
        </div>
        <div style={{ marginTop: 26, height: 96, borderRadius: 26, background: GRAD, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800, color: "white", transform: `scale(${pressed})`, boxShadow: `0 16px 50px rgba(255,122,26,${forging ? 0.75 : 0.45})` }}>
          {forging && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${prog}%`, background: "rgba(255,255,255,0.22)" }} />}
          {forging && <div style={{ position: "absolute", width: 900 * ripple, height: 900 * ripple, borderRadius: "50%", background: "rgba(255,255,255,0.3)", opacity: 1 - ripple }} />}
          <span style={{ position: "relative" }}>{forging ? `Forging… ${Math.round(prog)}%` : "✦  Forge Content Pack"}</span>
        </div>
      </div>
      {/* iOS-style keyboard */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 400, background: "#1B1B24", borderTop: `1px solid ${C.line}`, padding: "22px 8px 0", transform: `translateY(${kbY}px)` }}>
        {KEY_ROWS.map((row, r) => (
          <div key={row} style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 14 }}>
            {row.split("").map((key) => {
              const hit = typing && key === last;
              return (
                <div key={key} style={{ width: 42, height: 60, borderRadius: 9, background: hit ? "#5A5A6E" : "#3A3A48", color: "white", fontSize: 26, fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center", transform: hit ? "translateY(-6px) scale(1.12)" : "none" }}>{key}</div>
              );
            })}
            {r === 2 && null}
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
          <div style={{ width: 110, height: 60, borderRadius: 9, background: "#2A2A36" }} />
          <div style={{ width: 260, height: 60, borderRadius: 9, background: typing && last === " " ? "#5A5A6E" : "#3A3A48" }} />
          <div style={{ width: 110, height: 60, borderRadius: 9, background: "#2A2A36" }} />
        </div>
      </div>
      {/* touch indicator */}
      <div style={{ position: "absolute", left: tx - 34, top: ty - 34, width: 68, height: 68, borderRadius: "50%", background: "rgba(255,255,255,0.35)", border: "3px solid rgba(255,255,255,0.8)", opacity: touchO, transform: `scale(${f >= tapF && f < tapF + 8 ? 0.75 : 1})`, zIndex: 10 }} />
    </div>
  );
};

const TABS = ["X", "in", "▶", "✉"];

const ResultsScreen: React.FC<{ f: number }> = ({ f }) => {
  const tab = M.cards.filter((c) => f >= S(c)).length - 1;
  const score = Math.round(k(f, S(M.cards[0]) + 10, S(M.cards[0]) + 70, 0, 87, P2_OUT));
  const body = (() => {
    if (tab <= 0)
      return (
        <>
          <div style={{ borderRadius: 22, background: C.panel2, padding: 22, border: `1px solid ${C.line}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: C.muted, letterSpacing: 1 }}>🔥 VIRALITY</span>
              <span style={{ fontFamily: display, fontSize: 52, fontWeight: 700 }}>{score}<span style={{ fontSize: 24, color: C.dim }}>/100</span></span>
            </div>
            <div style={{ height: 12, borderRadius: 6, background: "rgba(255,255,255,0.06)", marginTop: 10, overflow: "hidden" }}><div style={{ width: `${score}%`, height: "100%", background: GRAD }} /></div>
          </div>
          {["1/ Your roadmap is a guess. Here's how to stop guessing 👇", "2/ Talk to 10 customers before you write one line of code.", "3/ Charge before you build. Pre-sales are the only real yes."].map((tw, i) => (
            <div key={i} style={{ ...enter(f, S(M.cards[0]) + 14 + i * 4, 30, 24), marginTop: 14, borderRadius: 20, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.line}`, padding: 20, fontSize: 25, lineHeight: 1.35 }}>{tw}</div>
          ))}
        </>
      );
    if (tab === 1)
      return (
        <div style={{ borderRadius: 22, background: C.panel2, padding: 26, fontSize: 26, lineHeight: 1.45, border: `1px solid ${C.line}` }}>
          <b>I wasted 6 months building features nobody asked for.</b>
          <p style={{ color: "#D4D4D8", margin: "16px 0 0" }}>Here's the 2-week validation system I use now ↓</p>
          <p style={{ color: "#D4D4D8", margin: "16px 0 0" }}>1. Interview 10 customers<br />2. Sell before you build<br />3. Ship the smallest yes</p>
        </div>
      );
    if (tab === 2)
      return (
        <>
          {[["0–3s", "“Stop building. Start asking.”"], ["3–12s", "3 mistakes on screen, fast cuts"], ["12–25s", "The 2-week system, checklist"], ["25–30s", "“Follow for part 2.”"]].map(([tm, v], i) => (
            <div key={tm} style={{ display: "flex", gap: 16, marginBottom: 12, borderRadius: 20, background: i === 0 ? "rgba(255,122,26,0.1)" : C.panel2, border: `1px solid ${i === 0 ? "rgba(255,122,26,0.3)" : C.line}`, padding: 18, fontSize: 24 }}>
              <b style={{ color: C.forgeLight, width: 96, flexShrink: 0 }}>{tm}</b>{v}
            </div>
          ))}
        </>
      );
    return (
      <>
        {["The 6-month mistake I'll never repeat", "Stop building. Start asking.", "Your roadmap is a guess"].map((s, i) => (
          <div key={s} style={{ display: "flex", gap: 14, marginBottom: 12, borderRadius: 20, background: C.panel2, border: `1px solid ${C.line}`, padding: 18, fontSize: 24, fontWeight: 600 }}>
            <b style={{ color: C.forge }}>{"ABC"[i]}</b>{s}
          </div>
        ))}
        <div style={{ fontSize: 22, color: C.muted, lineHeight: 1.45, padding: "6px 6px 0" }}>Hey friend — quick story about the 6 months I'll never get back…</div>
      </>
    );
  })();

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: inter, color: C.text }}>
      <StatusBar />
      <div style={{ padding: "16px 32px 0" }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: C.green }}>✓ Content pack ready · 4 formats</div>
        <div style={{ fontFamily: display, fontSize: 38, fontWeight: 700, marginTop: 6 }}>Validate before you build</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginTop: 20, background: C.panel2, borderRadius: 18, padding: 6 }}>
          {TABS.map((t, i) => (
            <div key={t} style={{ textAlign: "center", padding: "12px 0", borderRadius: 13, fontSize: 24, fontWeight: 800, color: i === tab ? "white" : C.dim, background: i === tab ? GRAD : "transparent" }}>{t}</div>
          ))}
        </div>
        <div key={tab} style={{ marginTop: 20, ...enter(f, S(M.cards[Math.max(tab, 0)]), 24, 20) }}>{body}</div>
      </div>
      <div style={{ position: "absolute", left: 32, right: 32, bottom: 44, display: "flex", gap: 12 }}>
        <div style={{ flex: 1, height: 78, borderRadius: 22, background: GRAD, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 800 }}>Save to Vault</div>
        <div style={{ width: 150, height: 78, borderRadius: 22, border: `2px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700 }}>Copy</div>
      </div>
    </div>
  );
};

const VoiceScreen: React.FC<{ f: number }> = ({ f }) => {
  const v0 = S(M.voice);
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: inter, color: C.text }}>
      <StatusBar />
      <div style={{ padding: "16px 32px 0" }}>
        <div style={{ fontFamily: display, fontSize: 40, fontWeight: 700 }}>Brand Voice</div>
        <div style={{ ...enter(f, v0 + 4, 40, 26), marginTop: 24, borderRadius: 28, padding: 28, background: "linear-gradient(160deg, rgba(255,122,26,0.18), rgba(236,72,153,0.12))", border: "1.5px solid rgba(255,122,26,0.35)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: GRAD, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>🎙</div>
            <div>
              <div style={{ fontSize: 30, fontWeight: 800 }}>My founder voice</div>
              <div style={{ fontSize: 20, color: C.green, fontWeight: 600 }}>✓ Trained on 12 of your posts</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, height: 140, marginTop: 22 }}>
            {Array.from({ length: 30 }).map((_, i) => {
              const h = 20 + Math.abs(Math.sin(f / 5 + i * 0.7) * Math.cos(f / 9 + i * 0.3)) * 110 * k(f, v0 + 8, v0 + 30, 0, 1);
              return <div key={i} style={{ flex: 1, height: h, borderRadius: 6, background: GRAD, opacity: 0.55 + 0.45 * Math.sin(i / 3 + f / 12) ** 2 }} />;
            })}
          </div>
        </div>
        <div style={{ marginTop: 26, fontSize: 18, fontWeight: 700, letterSpacing: 1.5, color: C.muted }}>TONE</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
          {["Confident", "Direct", "Witty", "No jargon"].map((t, i) => (
            <span key={t} style={enter(f, v0 + 14 + i * 3, 20, 22)}><Chip on={i === 0}>{t}</Chip></span>
          ))}
        </div>
        <div style={{ ...enter(f, v0 + 26, 20, 24), marginTop: 28, display: "flex", justifyContent: "space-between", alignItems: "center", borderRadius: 22, background: C.panel2, padding: "22px 24px", border: `1px solid ${C.line}` }}>
          <span style={{ fontSize: 24, fontWeight: 600 }}>Use in every pack</span>
          <div style={{ width: 84, height: 48, borderRadius: 24, background: C.green, position: "relative" }}><div style={{ position: "absolute", right: 5, top: 5, width: 38, height: 38, borderRadius: 19, background: "white" }} /></div>
        </div>
      </div>
    </div>
  );
};

const SplashScreen: React.FC<{ f: number }> = ({ f }) => {
  const a = S(M.reveal);
  const lp = sp(f, a + 10, 11, 160);
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 50% 42%, rgba(255,122,26,0.28), transparent 60%)" }}>
      <div style={{ transform: `scale(${lp}) rotate(${(1 - lp) * -120}deg)` }}><Logo size={190} /></div>
      <div style={{ ...enter(f, a + 22, 30, 28), marginTop: 44, fontFamily: display, fontSize: 64, fontWeight: 700, color: C.text, letterSpacing: -2 }}>HookForge<span style={{ color: C.forge }}>AI</span></div>
      <div style={{ ...enter(f, a + 32, 20, 28), marginTop: 12, fontFamily: inter, fontSize: 26, color: C.muted }}>One idea. Every platform.</div>
    </div>
  );
};

const CtaScreen: React.FC<{ f: number }> = ({ f }) => {
  const tapF = S(M.ctaTap);
  const done = f >= tapF + 8;
  const ripple = k(f, tapF, tapF + 32, 0, 1, P2_OUT);
  const tp = k(f, tapF - 22, tapF, 0, 1, IN_OUT);
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: inter, color: C.text, background: "radial-gradient(circle at 50% 30%, rgba(255,122,26,0.22), transparent 60%)" }}>
      <StatusBar />
      <div style={{ padding: "60px 40px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Logo size={120} />
        <div style={{ fontFamily: display, fontSize: 50, fontWeight: 700, lineHeight: 1.08, marginTop: 36, letterSpacing: -1 }}>Turn one idea into a <span style={gradText}>week of content</span></div>
        <div style={{ fontSize: 24, color: C.muted, marginTop: 20 }}>X · LinkedIn · Shorts · Newsletter</div>
        <div style={{ marginTop: 56, width: "100%", height: 104, borderRadius: 30, background: done ? C.green : GRAD, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 800, transform: `scale(${f >= tapF && f < tapF + 7 ? 0.94 : 1})`, boxShadow: `0 20px 60px ${done ? "rgba(52,211,153,0.5)" : "rgba(255,122,26,0.55)"}` }}>
          <div style={{ position: "absolute", width: 1000 * ripple, height: 1000 * ripple, borderRadius: "50%", background: "rgba(255,255,255,0.3)", opacity: f >= tapF ? 1 - ripple : 0 }} />
          <span style={{ position: "relative" }}>{done ? "✓ 3 free packs unlocked" : "Start free"}</span>
        </div>
        <div style={{ fontSize: 22, color: C.dim, marginTop: 20 }}>No credit card · Pro $9.90/mo</div>
      </div>
      <div style={{ position: "absolute", left: 264 - 34 + (1 - tp) * 120, top: 742 - 34 + (1 - tp) * 260 - Math.sin(tp * Math.PI) * 80, width: 68, height: 68, borderRadius: "50%", background: "rgba(255,255,255,0.35)", border: "3px solid rgba(255,255,255,0.85)", opacity: k(f, tapF - 24, tapF - 16, 0, 1) * (1 - k(f, tapF + 10, tapF + 20, 0, 1)), transform: `scale(${f >= tapF && f < tapF + 8 ? 0.75 : 1})` }} />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// Scene 1 · Hook (0 → 3.4s)
// ═══════════════════════════════════════════════════════════════════════════

const CHAOS = [
  { t: "thread_v7_FINAL.txt", x: 60, y: 210, r: -9 },
  { t: "LinkedIn draft???", x: 640, y: 290, r: 7 },
  { t: "TikTok script (empty)", x: 70, y: 1390, r: 6 },
  { t: "newsletter — due today", x: 560, y: 1500, r: -6 },
  { t: "ideas_backlog.docx", x: 610, y: 1720, r: 4 },
  { t: "repurpose this??", x: 90, y: 1700, r: -4 },
];

const HookScene: React.FC<{ f: number }> = ({ f }) => {
  const end = S(M.reveal);
  // speed-ramp exit: everything accelerates upward (power4.in), cut on the fastest frame
  const ramp = k(f, end - 22, end, 0, 1, P4_IN);
  const words = [
    { w: "Still spending", at: 0.33, size: 92, y: 560 },
    { w: "HOURS", at: 1.18, size: 290, y: 690, hero: true },
    { w: "repurposing", at: 1.88, size: 112, y: 1010 },
  ];
  const oneAt = S(2.55);
  const ideaAt = S(2.85);
  const shake = f >= S(1.18) && f < S(1.18) + 16 ? Math.sin(f * 3.1) * (S(1.18) + 16 - f) * 1.6 : 0;
  const clockRot = f * 14;
  return (
    <AbsoluteFill style={{ transform: `translateY(${-760 * ramp}px) scaleY(${1 + ramp * 0.25})`, filter: `blur(${ramp * 18}px)`, opacity: 1 - ramp * 0.3 }}>
      {/* chaos: drafts drifting in the periphery */}
      {CHAOS.map((c, i) => {
        const e = enter(f, 4 + i * 4, 40, 26);
        const jitter = Math.sin(f / 6 + i) * 3;
        return (
          <div key={c.t} style={{ position: "absolute", left: c.x + Math.sin(f / 50 + i) * 12, top: c.y + jitter, ...e, transform: `${e.transform} rotate(${c.r + Math.sin(f / 30 + i) * 2}deg)`, fontFamily: inter, fontSize: 30, fontWeight: 600, color: "#E4E4E7", padding: "20px 26px", borderRadius: 18, background: "rgba(28,28,40,0.85)", border: `1.5px solid ${C.line}`, boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
            <span style={{ color: i % 2 ? "#F87171" : C.forgeLight, marginRight: 12 }}>●</span>
            {c.t}
          </div>
        );
      })}
      {/* clock behind HOURS */}
      <svg width="520" height="520" viewBox="0 0 100 100" style={{ position: "absolute", left: 280, top: 560, opacity: 0.22 * k(f, S(1.0), S(1.3), 0, 1) }}>
        <circle cx="50" cy="50" r="46" fill="none" stroke={C.forge} strokeWidth="2" />
        {Array.from({ length: 12 }).map((_, i) => <line key={i} x1="50" y1="8" x2="50" y2="14" stroke={C.forge} strokeWidth="2" transform={`rotate(${i * 30} 50 50)`} />)}
        <line x1="50" y1="50" x2="50" y2="18" stroke="white" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${clockRot} 50 50)`} />
        <line x1="50" y1="50" x2="50" y2="30" stroke="white" strokeWidth="4" strokeLinecap="round" transform={`rotate(${clockRot / 12} 50 50)`} />
      </svg>
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${shake}px)` }}>
        {words.map((w) => {
          const at = S(w.at);
          const p = w.hero ? sp(f, at, 9, 220) : k(f, at, at + 26, 0, 1);
          const o = k(f, at, at + 10, 0, 1);
          return (
            <div key={w.w} style={{ position: "absolute", left: 0, right: 0, top: w.y, textAlign: "center", fontFamily: w.hero ? display : inter, fontWeight: w.hero ? 700 : 800, fontSize: w.size, letterSpacing: w.hero ? -10 : -3, lineHeight: 1, color: C.text, opacity: o, filter: `blur(${(1 - o) * 10}px)`, transform: w.hero ? `scale(${1.6 - 0.6 * p})` : `translateY(${(1 - p) * 50}px)`, ...(w.hero ? gradText : {}), textShadow: w.hero ? undefined : "0 10px 40px rgba(0,0,0,0.6)" }}>
              {w.w}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 0, right: 0, top: 1150, textAlign: "center", fontFamily: inter, fontWeight: 800, fontSize: 150, letterSpacing: -5, color: C.text }}>
          <span style={{ display: "inline-block", opacity: k(f, oneAt, oneAt + 8, 0, 1), transform: `scale(${1.7 - 0.7 * sp(f, oneAt, 8, 260)})`, color: C.forge, textShadow: "0 0 60px rgba(255,122,26,0.6)" }}>ONE</span>{" "}
          <span style={{ display: "inline-block", ...enter(f, ideaAt, 40, 22) }}>idea?</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// Scene 2–4 · Phone stage (3.4 → 14.7s)
// ═══════════════════════════════════════════════════════════════════════════

const CARD_POS = [
  { x: 24, y: 330, r: -7, ry: 14 },
  { x: 636, y: 610, r: 6, ry: -14 },
  { x: 24, y: 1050, r: 5, ry: 14 },
  { x: 636, y: 1290, r: -5, ry: -14 },
];

const OutputCard: React.FC<{ f: number; i: number }> = ({ f, i }) => {
  const at = S(M.cards[i]);
  const pos = CARD_POS[i];
  const p = k(f, at, at + 32, 0, 1, EXPO_OUT);
  const o = k(f, at, at + 10, 0, 1);
  const newest = M.cards.filter((c) => f >= S(c)).length - 1 === i;
  const dof = newest || f >= S(M.cards[3]) + 40 ? 0 : 1;
  const out = f >= S(M.voice) - 6 ? k(f, S(M.voice) - 6, S(M.voice) + 9, 0, 1, P3_IN) : 0;
  const cx = 540 - 210;
  const cy = 980 - 120;
  const x = cx + (pos.x - cx) * p;
  const y = cy + (pos.y - cy) * p + Math.sin(f / 40 + i * 1.7) * 8 * p;
  const score = Math.round(k(f, at + 10, at + 70, 0, 87, P2_OUT));
  const meta = [
    { badge: "X", color: "#18181B", title: "X Thread", line: "1/ Your roadmap is a guess. Here's how to stop guessing 👇" },
    { badge: "in", color: "#0A66C2", title: "LinkedIn Post", line: "I wasted 6 months building features nobody asked for." },
    { badge: "▶", color: "#E11D48", title: "30s Video Script", line: "[0–3s] “Stop building. Start asking.”" },
    { badge: "✉", color: "#7C3AED", title: "Newsletter", line: "Subject: The 6-month mistake I'll never repeat" },
  ][i];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 420, padding: "24px 26px", borderRadius: 32, background: "rgba(16,16,26,0.94)", border: `2px solid ${newest ? "rgba(255,122,26,0.55)" : C.line}`, boxShadow: newest ? "0 40px 100px rgba(0,0,0,0.7), 0 0 60px rgba(255,122,26,0.25)" : "0 30px 80px rgba(0,0,0,0.6)", opacity: o * (1 - out) * (dof ? 0.6 : 1), filter: `blur(${dof * 2.5 + out * 12}px)`, transform: `perspective(1400px) rotateY(${pos.ry * (1 - p * 0.5)}deg) rotate(${pos.r * p}deg) scale(${(0.3 + 0.7 * p) * (newest ? 1.04 : 0.96) * (1 - out * 0.4)})`, zIndex: newest ? 5 : 2, fontFamily: inter, color: C.text }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ width: 62, height: 62, borderRadius: 18, background: meta.color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: display, fontWeight: 700, fontSize: 30, color: "white", border: "1px solid rgba(255,255,255,0.15)" }}>{meta.badge}</div>
        <div style={{ flex: 1, fontFamily: display, fontSize: 31, fontWeight: 700 }}>{meta.title}</div>
        {i === 0 ? (
          <div style={{ fontFamily: display, fontSize: 40, fontWeight: 700 }}>{score}<span style={{ fontSize: 20, color: C.dim }}>/100</span></div>
        ) : (
          <div style={{ fontSize: 26, color: C.green, fontWeight: 800 }}>✓</div>
        )}
      </div>
      {i === 0 && <div style={{ height: 10, borderRadius: 5, background: "rgba(255,255,255,0.06)", marginTop: 16, overflow: "hidden" }}><div style={{ width: `${score}%`, height: "100%", background: GRAD }} /></div>}
      <div style={{ marginTop: 16, fontSize: 24, lineHeight: 1.4, color: "#D4D4D8" }}>{meta.line}</div>
    </div>
  );
};

const PhoneStage: React.FC<{ f: number }> = ({ f }) => {
  const a = S(M.reveal);
  // phone arrives from below (same direction the hook left) and brakes long (expo.out)
  const arr = k(f, a, a + 66, 0, 1, EXPO_OUT);
  // outer camera: push / pull moves that overlap; inner: continuous linear drift
  const push = k(f, S(M.create) - 8, S(M.create) + 60, 0, 1, P2_OUT) - k(f, S(M.results) - 10, S(M.results) + 50, 0, 1, EXPO_OUT);
  const pull = k(f, S(M.results) - 10, S(M.results) + 50, 0, 1, EXPO_OUT) * (1 - k(f, S(M.voice) - 8, S(M.voice) + 40, 0, 1, P2_OUT));
  const side = k(f, S(M.voice) - 8, S(M.voice) + 44, 0, 1, EXPO_OUT);
  const punch = f >= S(M.voicePunch) ? Math.sin(k(f, S(M.voicePunch), S(M.voicePunch) + 50, 0, 1, P2_OUT) * Math.PI) : 0;
  const scale = 1 + push * 0.36 - pull * 0.22 - side * 0.12 + punch * 0.04;
  const ty = push * 260 + pull * 60;
  const tx = -side * 190;
  const drift = 1 + (f - a) * 0.00009;
  // speed-ramp exit to the left into the price scene
  const exitR = k(f, S(M.price) - 24, S(M.price), 0, 1, P4_IN);

  let screen: React.ReactNode;
  if (f < S(M.create)) screen = <SplashScreen f={f} />;
  else if (f < S(M.results)) screen = <CreateScreen f={f} />;
  else if (f < S(M.voice)) screen = <ResultsScreen f={f} />;
  else screen = <VoiceScreen f={f} />;

  const glare = -30 + ((f - a) % 400) / 400 * 190;
  const ry = -10 + Math.sin(f / 70) * 4 + side * 22 + (1 - arr) * -30;
  const rx = 8 + (1 - arr) * 40;

  const titleIn = (at: number, until: number) => ({ ...enter(f, at, 40, 28), ...(f >= until ? exitStyle(f, until, 14) : {}) });

  return (
    <AbsoluteFill style={{ transform: `translateX(${-900 * exitR}px)`, filter: `blur(${exitR * 16}px)` }}>
      {/* top titles (one at a time) */}
      {f < S(M.create) + 10 && (
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", fontFamily: display, fontSize: 84, fontWeight: 700, letterSpacing: -2, color: C.text, ...titleIn(S(3.72), S(M.create) - 4) }}>
          Meet <span style={gradText}>HookForge AI</span>
        </div>
      )}
      {f >= S(M.results) && f < S(M.voice) + 10 && (
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", fontFamily: display, fontSize: 70, fontWeight: 700, letterSpacing: -2, color: C.text, ...titleIn(S(M.results) + 4, S(M.voice) - 6) }}>
          1 idea → <span style={gradText}>4 ready drafts</span>
        </div>
      )}
      {f >= S(M.voice) && (
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", fontFamily: display, fontSize: 86, fontWeight: 700, letterSpacing: -2, color: C.text, ...enter(f, S(M.voice) + 8, 40, 28) }}>
          Sounds like <span style={{ ...gradText, display: "inline-block", transform: `scale(${1 + punch * 0.18})` }}>YOU.</span>
        </div>
      )}

      {/* camera */}
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty + (1 - arr) * 1100}px) scale(${scale})`, transformOrigin: "50% 50%" }}>
        <AbsoluteFill style={{ transform: `scale(${drift})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ marginTop: 80, transform: `perspective(2200px) rotateX(${rx}deg) rotateY(${ry}deg)`, filter: f >= S(M.results) && f < S(M.voice) - 6 ? "brightness(0.8)" : "none" }}>
            <Phone glare={glare}>{screen}</Phone>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>

      {/* cards fly out of the phone, each on its spoken word */}
      {f >= S(M.cards[0]) && f < S(M.voice) + 12 && M.cards.map((_, i) => (f >= S(M.cards[i]) ? <OutputCard key={i} f={f} i={i} /> : null))}

      {/* tone chips orbit the phone in the voice beat */}
      {f >= S(M.voice) && ["Confident", "Direct", "Witty"].map((t, i) => {
        const at = S(M.voice) + 18 + i * 5;
        const e = enter(f, at, 50, 28);
        return (
          <div key={t} style={{ position: "absolute", left: 650 + (i % 2) * 70, top: 560 + i * 190 + Math.sin(f / 35 + i) * 10, ...e, fontFamily: inter, fontSize: 40, fontWeight: 800, padding: "20px 34px", borderRadius: 999, color: "white", background: i === 0 ? GRAD : "rgba(20,20,30,0.9)", border: i === 0 ? "none" : "2px solid rgba(255,122,26,0.45)", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
            {t}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// Scene 5 · Price (14.7 → 17.55s)
// ═══════════════════════════════════════════════════════════════════════════

const Confetti: React.FC<{ f: number; at: number }> = ({ f, at }) => {
  if (f < at) return null;
  const t = (f - at) / PROMO_FPS;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 90 }).map((_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const vx = (300 + random(`vx${i}`) * 900) * -side;
        const vy = -(900 + random(`vy${i}`) * 1300);
        const x = (side < 0 ? 0 : 1080) + vx * t;
        const y = 1250 + vy * t + 1700 * t * t;
        const rot = random(`r${i}`) * 720 * t * 3;
        const colors = [C.forge, C.ember, C.forgeLight, "#FFFFFF", "#A78BFA"];
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 14 + random(`w${i}`) * 12, height: 8 + random(`h${i}`) * 10, background: colors[i % colors.length], borderRadius: 3, transform: `rotate(${rot}deg) rotateX(${rot * 2}deg)`, opacity: Math.max(0, 1 - t / 1.6) }} />;
      })}
    </AbsoluteFill>
  );
};

const PriceScene: React.FC<{ f: number }> = ({ f }) => {
  const a = S(M.price);
  const slam = S(M.priceSlam);
  // arrives from the right, matching the phone's exit to the left, and keeps drifting
  const arr = k(f, a, a + 80, 0, 1, EXPO_OUT);
  const driftX = (f - a) * -0.25;
  const unlimitedIn = sp(f, S(14.8), 10, 200);
  const regroup = k(f, S(15.8), S(15.8) + 30, 0, 1, P3_OUT);
  const priceP = sp(f, slam, 8, 220);
  const shake = f >= slam && f < slam + 14 ? Math.sin(f * 3.3) * (slam + 14 - f) * 1.5 : 0;
  const exitR = k(f, S(M.cta) - 22, S(M.cta), 0, 1, P4_IN);
  return (
    <AbsoluteFill style={{ transform: `translate(${(1 - arr) * 700 + driftX + shake}px, ${-exitR * 900}px)`, filter: `blur(${(1 - Math.min(1, arr * 3)) * 14 + exitR * 18}px)` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560 - regroup * 260, textAlign: "center" }}>
        <div style={{ fontFamily: display, fontSize: 900, fontWeight: 700, lineHeight: 0.6, opacity: 0.08 * unlimitedIn, ...gradText, position: "absolute", left: 0, right: 0, top: -120 }}>∞</div>
        <div style={{ fontFamily: display, fontWeight: 700, fontSize: 170 - regroup * 50, letterSpacing: -6, color: C.text, transform: `scale(${1.5 - 0.5 * unlimitedIn})`, opacity: Math.min(1, unlimitedIn * 1.5) }}>
          Unlimited<span style={{ color: C.forge }}>.</span>
        </div>
        <div style={{ ...enter(f, S(15.82), 30, 24), fontFamily: inter, fontSize: 48, fontWeight: 600, color: C.muted, marginTop: 10 }}>content packs, for just</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 760, padding: "60px 40px 54px", borderRadius: 56, textAlign: "center", background: "rgba(14,14,22,0.92)", border: "3px solid rgba(255,122,26,0.5)", boxShadow: "0 0 160px rgba(255,122,26,0.35), 0 60px 120px rgba(0,0,0,0.7)", ...enter(f, S(15.9), 90, 30) }}>
        <div style={{ fontFamily: inter, fontSize: 34, fontWeight: 800, letterSpacing: 4, color: C.forgeLight }}>HOOKFORGE PRO</div>
        <div style={{ fontFamily: display, fontSize: 230, fontWeight: 700, letterSpacing: -8, lineHeight: 1, marginTop: 14, color: C.text, transform: `scale(${f < slam ? 0 : priceP})` }}>
          $9.90<span style={{ fontSize: 70, color: C.dim, letterSpacing: 0 }}>/mo</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 34, flexWrap: "wrap" }}>
          {["Unlimited packs", "Brand Voices", "Content Vault"].map((t, i) => (
            <span key={t} style={enter(f, slam + 14 + i * 4, 30, 24)}>
              <Chip on={false} style={{ fontSize: 30, padding: "14px 24px" }}>✓ {t}</Chip>
            </span>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1420, textAlign: "center", fontFamily: inter, fontSize: 44, fontWeight: 600, color: C.muted, ...enter(f, slam + 40, 30, 28) }}>
        Cancel anytime. <span style={{ color: C.text }}>Start with 3 free packs.</span>
      </div>
      <Confetti f={f} at={slam} />
    </AbsoluteFill>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// Scene 6 · CTA + end card (17.55 → 22s)
// ═══════════════════════════════════════════════════════════════════════════

const CtaScene: React.FC<{ f: number }> = ({ f }) => {
  const a = S(M.cta);
  const arr = k(f, a, a + 70, 0, 1, EXPO_OUT);
  const endP = k(f, S(M.endLogo), S(M.endLogo) + 70, 0, 1, EXPO_OUT);
  const drift = 1 + (f - a) * 0.00008;
  const glare = -30 + k(f, S(M.endLogo) + 10, S(M.endLogo) + 70, 0, 1, P2_OUT) * 200;
  const logoP = sp(f, S(M.endLogo) + 6, 12, 160);
  const shimmer = k(f, S(M.endLogo) + 40, S(M.endLogo) + 100, -40, 140, P2_OUT);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${(1 - arr) * 1200 - endP * 140}px) scale(${(0.74 - endP * 0.08) * drift})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ marginTop: -60, transform: `perspective(2200px) rotateX(${6 + (1 - arr) * 30}deg) rotateY(${Math.sin(f / 80) * 5}deg)` }}>
          <Phone glare={glare}><CtaScreen f={f} /></Phone>
        </div>
      </AbsoluteFill>
      {/* end card lockup */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1390 - endP * 60, display: "flex", flexDirection: "column", alignItems: "center", opacity: k(f, a + 24, a + 44, 0, 1) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, transform: `scale(${0.85 + 0.15 * logoP})` }}>
          <Logo size={110} glow={0.5 + 0.4 * endP} />
          <div style={{ position: "relative", fontFamily: display, fontSize: 96, fontWeight: 700, letterSpacing: -3, color: C.text, overflow: "hidden" }}>
            HookForge<span style={{ color: C.forge }}>AI</span>
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, transparent ${shimmer - 20}%, rgba(255,255,255,0.55) ${shimmer}%, transparent ${shimmer + 20}%)`, mixBlendMode: "overlay" }} />
          </div>
        </div>
        <div style={{ marginTop: 34, fontFamily: inter, fontSize: 48, fontWeight: 800, color: "white", padding: "26px 60px", borderRadius: 999, background: GRAD, boxShadow: "0 24px 80px rgba(255,122,26,0.55)", transform: `scale(${1 + Math.max(0, Math.sin((f - S(M.endLogo)) / 10)) * 0.03 * endP})`, ...enter(f, a + 30, 40, 30) }}>
          Start free → hookforge.ai
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// Composition
// ═══════════════════════════════════════════════════════════════════════════

/** Music ducks ~12 dB under the voice, with 0.15s ramps (no clicks), and opens up in the gaps. */
function musicVolume(frame: number): number {
  const t = frame / PROMO_FPS;
  const RAMP = 0.15;
  let duck = 0;
  for (const [a, b] of VO_WINDOWS) {
    const inside = Math.min(1, Math.max(0, (t - (a - RAMP)) / RAMP), Math.max(0, (b + RAMP - t) / RAMP));
    duck = Math.max(duck, Math.min(1, inside));
  }
  const open = t > 19.1 ? 0.55 : 0.4;
  const ducked = 0.13;
  return open + (ducked - open) * duck;
}

export const HookForgePromo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Audio src={staticFile("music.wav")} volume={musicVolume} />
      <Audio src={staticFile("sfx.wav")} volume={0.6} />
      <Sequence from={VO_OFFSET}>
        <Audio src={staticFile("voiceover.wav")} volume={1} />
      </Sequence>

      <Backdrop f={f} />
      {f < S(M.reveal) && <HookScene f={f} />}
      {f >= S(M.reveal) && f < S(M.price) && <PhoneStage f={f} />}
      {f >= S(M.price) && f < S(M.cta) && <PriceScene f={f} />}
      {f >= S(M.cta) && <CtaScene f={f} />}
      <Captions f={f} />
      <Finish f={f} />
    </AbsoluteFill>
  );
};
