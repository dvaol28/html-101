"""
Generates the HookForge promo sound-effects layer (public/sfx.wav, 22s stereo)
timed to the edit marks in src/HookForgePromo.tsx.

Music comes from Epidemic Sound (public/music.wav) and the voiceover from
ElevenLabs (public/voiceover.mp3); this file only builds the SFX layer.

Pure numpy + stdlib. Re-run after changing edit marks:
    python3 scripts/make-soundtrack.py
"""

import wave
from pathlib import Path

import numpy as np

SR = 48000
DURATION = 22.0
N = int(SR * DURATION)
rng = np.random.default_rng(11)

left = np.zeros(N)
right = np.zeros(N)


def add(sig: np.ndarray, at: float, gain: float = 1.0, pan: float = 0.0) -> None:
    i = int(round(at * SR))
    if i < 0:
        sig = sig[-i:]
        i = 0
    if i >= N:
        return
    sig = sig[: N - i] * gain
    left[i : i + len(sig)] += sig * (1 - max(pan, 0))
    right[i : i + len(sig)] += sig * (1 + min(pan, 0))


def lowpass(x: np.ndarray, width: int) -> np.ndarray:
    return np.convolve(x, np.ones(width) / width, mode="same")


def env(n: int, attack: float, decay: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.clip(t / max(attack, 1e-4), 0, 1) * np.exp(-t / decay)


def sweep(f0: float, f1: float, n: int, curve: float = 1.0) -> np.ndarray:
    t = np.linspace(0, 1, n) ** curve
    return 2 * np.pi * np.cumsum(f0 + (f1 - f0) * t) / SR


# ─── Sound design ─────────────────────────────────────────────────────────

def impact(size: float = 1.0) -> np.ndarray:
    n = int((0.9 + 0.8 * size) * SR)
    t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(38 + 90 * np.exp(-t * 14)) / SR) * np.exp(-t * (4.5 - size * 1.5))
    crack = lowpass(rng.standard_normal(n), 3) * np.exp(-t * 30)
    body = lowpass(rng.standard_normal(n), 40) * np.exp(-t * 6) * 0.6
    return (boom * 0.95 + crack * 0.45 * size + body * 0.5) * 0.9


def sub_drop(length: float = 1.2) -> np.ndarray:
    n = int(length * SR)
    t = np.arange(n) / SR
    return np.sin(sweep(90, 32, n, 0.6)) * np.exp(-t * 2.4) * np.clip(t / 0.01, 0, 1)


def whoosh(length: float, peak: float = 0.6, bright: float = 0.5) -> np.ndarray:
    """Noise sweep whose loudest point sits at `peak` (0-1) of its length."""
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    shape = np.where(t < peak, (t / peak) ** 2.2, np.exp(-(t - peak) / (1 - peak) * 4))
    noise = rng.standard_normal(n)
    dark = lowpass(noise, 28)
    air = noise - lowpass(noise, 6)
    mix = dark * (1 - bright) + air * bright * 0.6
    st = np.sin(sweep(180, 900, n, 1.5)) * 0.08
    return (mix + st) * shape * 0.55


def riser(length: float) -> np.ndarray:
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    tone = np.sin(sweep(220, 1400, n, 2.0)) * 0.25 + np.sin(sweep(110, 700, n, 2.0)) * 0.2
    noise = rng.standard_normal(n)
    noise = noise - lowpass(noise, 5)
    return (tone + noise * 0.25) * t**2.4 * 0.6


def pop(freq: float, length: float = 0.16) -> np.ndarray:
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * np.cumsum(freq * (1 + 1.2 * np.exp(-t * 45))) / SR)
    return s * env(n, 0.001, 0.04) * 0.55


def tick(freq: float = 3200) -> np.ndarray:
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + lowpass(rng.standard_normal(n), 2) * 0.6
    return s * env(n, 0.0004, 0.005) * 0.35


def key_tap() -> np.ndarray:
    n = int(0.035 * SR)
    t = np.arange(n) / SR
    s = lowpass(rng.standard_normal(n), 4) * 0.7 + np.sin(2 * np.pi * rng.uniform(900, 1300) * t) * 0.4
    return s * env(n, 0.0004, 0.007) * 0.4


def click() -> np.ndarray:
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    s = lowpass(rng.standard_normal(n), 2) * env(n, 0.0003, 0.004) + np.sin(2 * np.pi * 180 * t) * env(n, 0.001, 0.02) * 0.8
    return s * 0.7


def chime(freqs: list[float], length: float = 1.3, decay: float = 3.0) -> np.ndarray:
    n = int(length * SR)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (decay + i)) / (1 + i * 0.6) for i, f in enumerate(freqs))
    return s * np.clip(t / 0.003, 0, 1) * 0.3


def shimmer(length: float = 1.6) -> np.ndarray:
    n = int(length * SR)
    out = np.zeros(n)
    for j in range(26):
        at = int(rng.uniform(0, 0.7) * SR)
        f = rng.choice([1568, 1760, 2093, 2349, 2637, 3136])
        c = chime([f], 0.6, 7)[: n - at]
        out[at : at + len(c)] += c * rng.uniform(0.3, 0.8)
    t = np.arange(n) / SR
    return out * np.exp(-t * 1.5) * 0.45


def glitch(length: float = 0.14) -> np.ndarray:
    n = int(length * SR)
    s = np.sign(np.sin(sweep(300, 1800, n))) * 0.4
    gate = (np.floor(np.arange(n) / (SR * 0.012)) % 2).astype(float)
    return s * gate * lowpass(rng.standard_normal(n), 2) * 0.6 + s * 0.15


def confetti(length: float = 0.9) -> np.ndarray:
    n = int(length * SR)
    out = np.zeros(n)
    for _ in range(40):
        at = int(rng.uniform(0, length * 0.8) * SR)
        c = (rng.standard_normal(int(0.008 * SR)) * env(int(0.008 * SR), 0.0002, 0.002))[: n - at]
        out[at : at + len(c)] += c * rng.uniform(0.2, 0.6)
    t = np.arange(n) / SR
    return (out - lowpass(out, 3)) * np.exp(-t * 2) * 0.8


def reverse_swell(length: float = 0.6) -> np.ndarray:
    return chime([1046.5, 1568, 2093], length, 4)[::-1] * 0.9


# ─── Event list (seconds, final video time — Portuguese voiceover cut) ──

# Hook — clock accelerating under the kinetic type
t = 0.85
gap = 0.26
while t < 3.0:
    add(tick(3000 if int(t * 10) % 2 else 2400), t, 0.55, pan=0.25)
    t += gap
    gap = max(0.11, gap * 0.93)
add(pop(360), 0.30, 0.35)
add(pop(420), 0.66, 0.35)
add(impact(0.35), 1.02, 0.45)  # HORAS (smaller than the apex)
add(pop(300), 1.38, 0.45)
add(pop(180, 0.22), 2.30, 0.7)  # UMA
add(click(), 2.30, 0.5)
add(pop(520), 2.65, 0.4)
add(riser(0.8), 2.45, 0.85)  # builds, ends and cuts at the speed-ramp
add(glitch(), 3.18, 0.6)
# 0.1s breath, then the biggest hit of the video (music drop lands here too)
add(impact(1.0), 3.40, 1.0)
add(sub_drop(1.4), 3.40, 0.9)
add(whoosh(0.55, 0.7, 0.3), 3.55 - 0.55 * 0.7, 0.55)  # phone brakes ~3.55
add(shimmer(), 3.62, 0.8)  # logo on the splash screen

# Demo
add(whoosh(0.5, 0.3, 0.2), 5.07, 0.35)  # camera push
for i in range(32):
    add(key_tap(), 5.3 + i * (1.3 / 32) + rng.uniform(-0.008, 0.008), 0.8, pan=rng.uniform(-0.15, 0.15))
add(click(), 7.15, 1.0)
add(riser(0.75), 7.2, 0.7)
add(whoosh(0.45, 0.75, 0.6), 7.95 - 0.45 * 0.75, 0.6)

# Cards — each on its spoken phrase; pop at launch, whoosh peaks on arrival
for i, (at, f) in enumerate(zip([8.45, 9.87, 11.63, 13.07], [523, 659, 784, 1046])):
    pan = -0.35 if i % 2 == 0 else 0.35
    add(pop(f), at, 0.55, pan=pan)
    add(whoosh(0.35, 0.7, 0.55 + i * 0.05), at + 0.2 - 0.35 * 0.7, 0.4, pan=pan)
add(chime([1318.5, 1975.5], 0.9), 9.62, 0.45)  # virality hits 87

# Voice beat
add(whoosh(0.6, 0.35, 0.35), 14.25, 0.45)
for i, at in enumerate([14.65, 14.73, 14.82]):
    add(pop(700 + i * 140), at, 0.35, pan=0.4)
add(shimmer(1.0), 15.3, 0.5)  # "VOCÊ." punch

# Price
add(whoosh(0.5, 0.85, 0.45), 15.8 - 0.5 * 0.85, 0.7)  # speed ramp peaks on the cut
add(impact(0.55), 15.91, 0.6)  # "Ilimitado."
add(riser(0.45), 16.55, 0.55)
add(impact(0.7), 17.0, 0.75)  # "$9.90"
add(chime([1568, 2093], 0.35, 6), 17.02, 0.55)
add(chime([2637, 3136, 4186], 1.2, 2.5), 17.13, 0.45)  # ka-ching ring
add(confetti(), 17.03, 0.6)

# CTA + end card
add(whoosh(0.6, 0.6, 0.3), 18.85 - 0.6 * 0.6, 0.5)
add(click(), 19.4, 0.8)
add(chime([1046.5, 1318.5, 1568], 0.9, 4), 19.53, 0.5)  # unlocked
add(reverse_swell(0.55), 20.6 - 0.55, 0.5)
add(chime([523.25, 1046.5, 1568, 2093], 1.4, 1.6), 20.6, 0.6)  # logo stinger
add(sub_drop(0.9), 20.6, 0.35)

# ─── Master ──────────────────────────────────────────────────────────────
stereo = np.stack([left, right], axis=1)
stereo = np.tanh(stereo * 1.1)
stereo /= np.max(np.abs(stereo)) + 1e-9
stereo *= 0.7  # ~-3 dBFS peak; final level is set in the composition

out = Path(__file__).resolve().parent.parent / "public" / "sfx.wav"
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((stereo * 32767).astype("<i2").tobytes())
print(f"Wrote {out}")
