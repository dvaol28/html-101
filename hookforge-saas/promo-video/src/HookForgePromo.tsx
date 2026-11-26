import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";

// ─── Timing (60fps · 22s = 1320 frames) ─────────────────────────────────────

export const PROMO_FPS = 60;

const SCENES = {
  hook: 210,
  brand: 180,
  demo: 330,
  outputs: 390,
  cta: 300,
} as const;

const TRANSITIONS = [22, 22, 22, 24] as const;

export const PROMO_DURATION_IN_FRAMES =
  Object.values(SCENES).reduce((a, b) => a + b, 0) - TRANSITIONS.reduce((a, b) => a + b, 0);

if (PROMO_DURATION_IN_FRAMES !== 22 * PROMO_FPS) {
  throw new Error(`Promo must be exactly 22s, got ${PROMO_DURATION_IN_FRAMES} frames.`);
}

// ─── Brand tokens ───────────────────────────────────────────────────────────

const { fontFamily: inter } = loadInter("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
const { fontFamily: display } = loadSpaceGrotesk("normal", { weights: ["500", "700"], subsets: ["latin"] });

const C = {
  bg: "#07070B",
  panel: "#0C0C14",
  panel2: "#13131F",
  border: "rgba(255,255,255,0.08)",
  text: "#F4F4F5",
  muted: "#A1A1AA",
  dim: "#71717A",
  forge: "#FF7A1A",
  forgeLight: "#FFC48A",
  ember: "#EC4899",
  green: "#34D399",
};

const GRADIENT = `linear-gradient(90deg, ${C.forge}, ${C.ember})`;

const gradientText: React.CSSProperties = {
  backgroundImage: `linear-gradient(90deg, ${C.forgeLight}, ${C.forge}, #F472B6)`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

// ─── Shared building blocks ─────────────────────────────────────────────────

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 60;
  const pulse = 0.55 + Math.sin(frame / 45) * 0.1;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          backgroundPosition: `0px ${frame * 0.6}px`,
          maskImage: "radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 30%, black 20%, transparent 75%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1300,
          height: 1300,
          left: -110 + drift,
          top: -520,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(255,122,26,${pulse * 0.45}) 0%, transparent 65%)`,
          filter: "blur(40px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1100,
          height: 1100,
          right: -480 - drift,
          bottom: -420,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(236,72,153,${pulse * 0.3}) 0%, transparent 65%)`,
          filter: "blur(40px)",
        }}
      />
    </AbsoluteFill>
  );
};

const FlameLogo: React.FC<{ size: number }> = ({ size }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.26,
      background: `linear-gradient(135deg, ${C.forge}, ${C.ember})`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      boxShadow: `0 0 ${size * 0.6}px rgba(255,122,26,0.55)`,
    }}
  >
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
      <path
        d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"
        stroke="white"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      background: "rgba(12,12,20,0.92)",
      border: `2px solid ${C.border}`,
      borderRadius: 40,
      boxShadow: "0 40px 120px -30px rgba(0,0,0,0.8)",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Spring-driven entrance: returns opacity + translateY + scale styles. */
function useEntrance(delay: number, distance = 80, damping = 14): React.CSSProperties {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping, mass: 0.8 } });
  return {
    opacity: interpolate(p, [0, 0.6], [0, 1], { extrapolateRight: "clamp" }),
    transform: `translateY(${(1 - p) * distance}px) scale(${0.92 + p * 0.08})`,
  };
}

// ─── Scene 1 · Hook ─────────────────────────────────────────────────────────

const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines: { text: string; delay: number; accent?: boolean; size: number }[] = [
    { text: "You spent", delay: 6, size: 110 },
    { text: "4 hours", delay: 22, accent: true, size: 230 },
    { text: "repurposing", delay: 44, size: 110 },
    { text: "ONE idea?", delay: 62, size: 150 },
  ];
  const stampP = spring({ frame: frame - 120, fps, config: { damping: 9, stiffness: 160 } });
  const shake = frame > 120 && frame < 140 ? Math.sin(frame * 2.4) * (140 - frame) * 0.6 : 0;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: display, transform: `translateX(${shake}px)` }}>
      <div style={{ textAlign: "center", lineHeight: 1.02 }}>
        {lines.map((l) => {
          const p = spring({ frame: frame - l.delay, fps, config: { damping: 12 } });
          return (
            <div
              key={l.text}
              style={{
                fontSize: l.size,
                fontWeight: 700,
                letterSpacing: -4,
                color: C.text,
                opacity: p,
                transform: `translateY(${(1 - p) * 60}px) scale(${0.8 + 0.2 * p})`,
                ...(l.accent ? gradientText : {}),
              }}
            >
              {l.text}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 330,
          fontFamily: inter,
          fontSize: 64,
          fontWeight: 700,
          color: "white",
          padding: "26px 56px",
          borderRadius: 999,
          background: GRADIENT,
          opacity: stampP,
          transform: `scale(${1.6 - stampP * 0.6}) rotate(${(1 - stampP) * -8}deg)`,
          boxShadow: "0 20px 80px rgba(255,122,26,0.6)",
        }}
      >
        There&apos;s a faster way.
      </div>
    </AbsoluteFill>
  );
};

// ─── Scene 2 · Brand reveal ─────────────────────────────────────────────────

const BrandScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logoP = spring({ frame: frame - 4, fps, config: { damping: 10, stiffness: 120 } });
  const nameStyle = useEntrance(24);
  const tagStyle = useEntrance(52);
  const glow = interpolate(frame, [0, 60, 180], [0, 1, 0.7], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: display }}>
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(255,122,26,${0.35 * glow}) 0%, transparent 60%)`,
        }}
      />
      <div style={{ transform: `scale(${logoP}) rotate(${(1 - logoP) * -180}deg)` }}>
        <FlameLogo size={260} />
      </div>
      <div style={{ ...nameStyle, marginTop: 70, fontSize: 150, fontWeight: 700, letterSpacing: -5, color: C.text }}>
        HookForge<span style={{ color: C.forge }}>AI</span>
      </div>
      <div style={{ ...tagStyle, marginTop: 30, fontFamily: inter, fontSize: 58, color: C.muted, fontWeight: 500 }}>
        One idea. <span style={{ color: C.text, fontWeight: 700 }}>Every platform.</span>
      </div>
    </AbsoluteFill>
  );
};

// ─── Scene 3 · Live demo (typing + forge) ───────────────────────────────────

const IDEA = "Most founders waste 6 months building features nobody asked for.";

const DemoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardStyle = useEntrance(0, 140);
  const labelStyle = useEntrance(10, 40);

  const typeStart = 30;
  const typeEnd = 170;
  const chars = Math.floor(interpolate(frame, [typeStart, typeEnd], [0, IDEA.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const typed = IDEA.slice(0, chars);
  const cursorOn = frame < typeEnd + 10 ? Math.floor(frame / 15) % 2 === 0 : false;

  // Pointer moves to the button and clicks.
  const moveP = interpolate(frame, [180, 225], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const clickFrame = 232;
  const pressed = frame >= clickFrame && frame < clickFrame + 10;
  const forging = frame >= clickFrame;
  const progress = interpolate(frame, [clickFrame + 4, SCENES.demo - 10], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const ripple = spring({ frame: frame - clickFrame, fps, config: { damping: 30 } });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: inter, padding: 70 }}>
      <div style={{ ...labelStyle, position: "absolute", top: 250, fontFamily: display, fontSize: 84, fontWeight: 700, color: C.text, letterSpacing: -2, textAlign: "center" }}>
        Drop in <span style={gradientText}>any idea</span>
      </div>

      <Card style={{ ...cardStyle, width: 940, padding: 56, position: "relative" }}>
        <div style={{ display: "flex", gap: 14, marginBottom: 40 }}>
          {["#EF4444", "#EAB308", "#22C55E"].map((c) => (
            <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c, opacity: 0.7 }} />
          ))}
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 3, color: C.muted, textTransform: "uppercase" }}>Your raw idea</div>
        <div
          style={{
            marginTop: 20,
            minHeight: 290,
            borderRadius: 28,
            background: C.panel2,
            border: `2px solid ${frame > typeStart && !forging ? "rgba(255,122,26,0.55)" : C.border}`,
            padding: 40,
            fontSize: 50,
            lineHeight: 1.35,
            color: C.text,
            fontWeight: 500,
          }}
        >
          {typed}
          <span style={{ display: "inline-block", width: 5, height: 56, marginLeft: 4, verticalAlign: "-8px", background: C.forge, opacity: cursorOn ? 1 : 0 }} />
        </div>

        <div style={{ display: "flex", gap: 16, marginTop: 30, flexWrap: "wrap" }}>
          {["Audience: SaaS founders", "Voice: My founder voice"].map((t, i) => (
            <div
              key={t}
              style={{
                fontSize: 28,
                color: C.forgeLight,
                padding: "12px 24px",
                borderRadius: 999,
                border: "2px solid rgba(255,122,26,0.35)",
                background: "rgba(255,122,26,0.1)",
                opacity: interpolate(frame, [150 + i * 12, 170 + i * 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              }}
            >
              {t}
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 44,
            height: 120,
            borderRadius: 30,
            background: GRADIENT,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            fontSize: 44,
            fontWeight: 700,
            color: "white",
            transform: `scale(${pressed ? 0.95 : 1})`,
            boxShadow: `0 20px 70px rgba(255,122,26,${forging ? 0.7 : 0.45})`,
            position: "relative",
            overflow: "hidden",
          }}
        >
          {forging && (
            <div
              style={{
                position: "absolute",
                width: 1400 * ripple,
                height: 1400 * ripple,
                borderRadius: "50%",
                background: "rgba(255,255,255,0.18)",
                opacity: 1 - ripple,
              }}
            />
          )}
          {forging ? `Forging your content pack… ${Math.round(progress)}%` : "✦  Forge Content Pack"}
        </div>
        {forging && (
          <div style={{ marginTop: 26, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
            <div style={{ width: `${progress}%`, height: "100%", background: GRADIENT, borderRadius: 7 }} />
          </div>
        )}

        {/* Pointer */}
        <svg
          width={80}
          height={80}
          viewBox="0 0 24 24"
          style={{
            position: "absolute",
            left: interpolate(moveP, [0, 1], [820, 520]),
            top: interpolate(moveP, [0, 1], [380, 720]),
            opacity: interpolate(frame, [175, 190, clickFrame + 40, clickFrame + 60], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            transform: `scale(${pressed ? 0.85 : 1})`,
            filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.6))",
          }}
        >
          <path d="M5 3l14 8-6 1.5L10 19z" fill="white" stroke="#111" strokeWidth={1} strokeLinejoin="round" />
        </svg>
      </Card>
    </AbsoluteFill>
  );
};

// ─── Scene 4 · Generated multi-platform cards ───────────────────────────────

const PlatformBadge: React.FC<{ label: string; color: string }> = ({ label, color }) => (
  <div
    style={{
      width: 72,
      height: 72,
      borderRadius: 20,
      background: color,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: display,
      fontWeight: 700,
      fontSize: 34,
      color: "white",
      flexShrink: 0,
    }}
  >
    {label}
  </div>
);

const OutputCard: React.FC<{
  delay: number;
  badge: string;
  badgeColor: string;
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}> = ({ delay, badge, badgeColor, title, right, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 13, mass: 0.9 } });
  return (
    <Card
      style={{
        width: 940,
        padding: "34px 40px",
        opacity: interpolate(p, [0, 0.5], [0, 1], { extrapolateRight: "clamp" }),
        transform: `translateX(${(1 - p) * 300}px) rotate(${(1 - p) * 4}deg)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <PlatformBadge label={badge} color={badgeColor} />
        <div style={{ flex: 1, fontFamily: display, fontSize: 44, fontWeight: 700, color: C.text }}>{title}</div>
        {right}
      </div>
      <div style={{ marginTop: 22, fontFamily: inter }}>{children}</div>
    </Card>
  );
};

const OutputsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const headStyle = useEntrance(0, 50);
  const virality = Math.round(interpolate(frame, [30, 120], [0, 87], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }));
  const copied = frame > 300;

  const line = (text: string, opts: React.CSSProperties = {}) => (
    <div style={{ fontSize: 32, lineHeight: 1.4, color: "#D4D4D8", ...opts }}>{text}</div>
  );

  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, gap: 30 }}>
      <div style={{ ...headStyle, textAlign: "center", fontFamily: display, fontSize: 76, fontWeight: 700, color: C.text, letterSpacing: -2, lineHeight: 1.05, marginBottom: 14 }}>
        4 platform-ready drafts
        <br />
        <span style={gradientText}>in 45 seconds</span>
      </div>

      <OutputCard
        delay={14}
        badge="X"
        badgeColor="#18181B"
        title="X Thread"
        right={
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: display, fontSize: 56, fontWeight: 700, color: C.text }}>
              {virality}
              <span style={{ fontSize: 28, color: C.dim }}>/100</span>
            </div>
            <div style={{ fontSize: 22, color: C.forgeLight, fontFamily: inter, fontWeight: 600, letterSpacing: 2 }}>🔥 VIRALITY</div>
          </div>
        }
      >
        <div style={{ height: 14, borderRadius: 7, background: "rgba(255,255,255,0.06)", overflow: "hidden", marginBottom: 20 }}>
          <div style={{ width: `${virality}%`, height: "100%", background: GRADIENT }} />
        </div>
        {line("1/ Nobody tells founders this: your roadmap is a guess.")}
        <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
          {["Hook A", "Hook B", "Hook C"].map((h, i) => (
            <div
              key={h}
              style={{
                fontSize: 24,
                fontWeight: 700,
                padding: "8px 20px",
                borderRadius: 999,
                color: i === 0 ? "white" : C.forgeLight,
                background: i === 0 ? GRADIENT : "rgba(255,122,26,0.12)",
              }}
            >
              {h}
            </div>
          ))}
        </div>
      </OutputCard>

      <OutputCard delay={44} badge="in" badgeColor="#0A66C2" title="LinkedIn Post">
        {line("I wasted 6 months building features nobody asked for.", { fontWeight: 700, color: C.text })}
        {line("Here's the 2-week validation system I use now ↓")}
      </OutputCard>

      <OutputCard delay={74} badge="▶" badgeColor="#E11D48" title="30s Short Script">
        {line("[0-3s] “Stop building. Start asking.”", { fontWeight: 600, color: C.text })}
        {line("[3-25s] 3-step system + on-screen checklist")}
      </OutputCard>

      <OutputCard
        delay={104}
        badge="✉"
        badgeColor="#7C3AED"
        title="Newsletter"
        right={
          <div
            style={{
              fontFamily: inter,
              fontSize: 26,
              fontWeight: 700,
              padding: "12px 24px",
              borderRadius: 16,
              color: copied ? C.green : C.muted,
              border: `2px solid ${copied ? "rgba(52,211,153,0.4)" : C.border}`,
            }}
          >
            {copied ? "✓ Copied" : "Copy"}
          </div>
        }
      >
        {line("Subject: The 6-month mistake I'll never repeat", { fontWeight: 600, color: C.text })}
        {line("+ 2 more subject lines to A/B test")}
      </OutputCard>
    </AbsoluteFill>
  );
};

// ─── Scene 5 · $9.90 CTA ────────────────────────────────────────────────────

const CtaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = useEntrance(0, 60);
  const priceP = spring({ frame: frame - 26, fps, config: { damping: 8, stiffness: 140 } });
  const perks = ["Unlimited content packs", "Custom Brand Voices", "Content Vault & tracker"];
  const btn = useEntrance(120, 60);
  const pulse = 1 + Math.max(0, Math.sin((frame - 150) / 9)) * 0.035 * (frame > 150 ? 1 : 0);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: inter, textAlign: "center" }}>
      <div style={{ ...title, fontFamily: display, fontSize: 96, fontWeight: 700, color: C.text, letterSpacing: -3, lineHeight: 1.02 }}>
        Post everywhere.
        <br />
        <span style={gradientText}>Every day.</span>
      </div>

      <Card style={{ marginTop: 70, width: 860, padding: "56px 60px", border: "2px solid rgba(255,122,26,0.45)", boxShadow: "0 0 120px rgba(255,122,26,0.3)" }}>
        <div style={{ fontSize: 34, fontWeight: 700, color: C.forgeLight, letterSpacing: 4 }}>HOOKFORGE PRO</div>
        <div
          style={{
            fontFamily: display,
            fontSize: 210,
            fontWeight: 700,
            color: C.text,
            letterSpacing: -6,
            lineHeight: 1,
            marginTop: 16,
            transform: `scale(${priceP})`,
          }}
        >
          $9.90<span style={{ fontSize: 64, color: C.dim, letterSpacing: 0 }}>/mo</span>
        </div>
        <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 18, alignItems: "flex-start", paddingLeft: 90 }}>
          {perks.map((perk, i) => {
            const o = interpolate(frame, [60 + i * 14, 78 + i * 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={perk} style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 42, color: "#E4E4E7", opacity: o, transform: `translateX(${(1 - o) * -40}px)` }}>
                <span style={{ width: 52, height: 52, borderRadius: 26, background: "rgba(255,122,26,0.18)", color: C.forge, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
                  ✓
                </span>
                {perk}
              </div>
            );
          })}
        </div>
      </Card>

      <div
        style={{
          ...btn,
          marginTop: 70,
          fontSize: 54,
          fontWeight: 700,
          color: "white",
          padding: "36px 70px",
          borderRadius: 999,
          background: GRADIENT,
          boxShadow: "0 24px 90px rgba(255,122,26,0.6)",
          transform: `${btn.transform} scale(${pulse})`,
        }}
      >
        Start free → hookforge.ai
      </div>
      <div style={{ ...btn, marginTop: 30, fontSize: 36, color: C.muted, transform: btn.transform }}>
        3 free content packs · No credit card
      </div>
    </AbsoluteFill>
  );
};

// ─── Composition ────────────────────────────────────────────────────────────

export const HookForgePromo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      {/* Soundtrack + synced SFX, generated by scripts/make-soundtrack.py */}
      <Audio src={staticFile("soundtrack.wav")} />
      <Background />
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={SCENES.hook}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITIONS[0] })} />
        <TransitionSeries.Sequence durationInFrames={SCENES.brand}>
          <BrandScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={linearTiming({ durationInFrames: TRANSITIONS[1] })} />
        <TransitionSeries.Sequence durationInFrames={SCENES.demo}>
          <DemoScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={linearTiming({ durationInFrames: TRANSITIONS[2] })} />
        <TransitionSeries.Sequence durationInFrames={SCENES.outputs}>
          <OutputsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITIONS[3] })} />
        <TransitionSeries.Sequence durationInFrames={SCENES.cta}>
          <CtaScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
