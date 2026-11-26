"""
Generates the HookForge promo soundtrack (22s, 44.1kHz stereo WAV) with sound
effects synced to the animation in src/HookForgePromo.tsx.

Pure numpy + stdlib, no samples or external services. Re-run after changing
scene timings:  python3 scripts/make-soundtrack.py
"""

import wave
from pathlib import Path

import numpy as np

SR = 44100
FPS = 60
DURATION = 22.0
N = int(SR * DURATION)
rng = np.random.default_rng(7)

# ─── Timeline (mirrors SCENES / TRANSITIONS in HookForgePromo.tsx) ─────────
SCENES = {"hook": 210, "brand": 180, "demo": 330, "outputs": 390, "cta": 300}
TRANS = [22, 22, 22, 24]
start = {}
f = 0
for i, (name, dur) in enumerate(SCENES.items()):
    start[name] = f
    f += dur - (TRANS[i] if i < len(TRANS) else 0)


def t(scene: str, frame: int) -> float:
    """Seconds for a frame offset inside a scene."""
    return (start[scene] + frame) / FPS


BPM = 120
BEAT = 60 / BPM
MUSIC_IN = t("brand", 0)  # full groove starts on the brand reveal

left = np.zeros(N)
right = np.zeros(N)


def add(sig: np.ndarray, at: float, gain: float = 1.0, pan: float = 0.0) -> None:
    i = int(at * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    left[i : i + len(sig)] += sig * (1 - max(pan, 0))
    right[i : i + len(sig)] += sig * (1 + min(pan, 0))


def env(n: int, attack: float, decay: float) -> np.ndarray:
    tt = np.arange(n) / SR
    a = np.clip(tt / max(attack, 1e-4), 0, 1)
    return a * np.exp(-tt / decay)


def lowpass(x: np.ndarray, width: int) -> np.ndarray:
    k = np.ones(width) / width
    return np.convolve(x, k, mode="same")


def note(freq: float) -> float:
    return freq


# ─── Instruments ────────────────────────────────────────────────────────────

def kick() -> np.ndarray:
    n = int(0.45 * SR)
    tt = np.arange(n) / SR
    pitch = 50 + 110 * np.exp(-tt * 28)
    phase = 2 * np.pi * np.cumsum(pitch) / SR
    return np.sin(phase) * np.exp(-tt * 7) * 0.9


def snare() -> np.ndarray:
    n = int(0.25 * SR)
    tt = np.arange(n) / SR
    noise = rng.standard_normal(n) - lowpass(rng.standard_normal(n), 8)
    tone = np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 30)
    return (noise * np.exp(-tt * 18) * 0.35 + tone * 0.3)


def hat() -> np.ndarray:
    n = int(0.06 * SR)
    noise = rng.standard_normal(n)
    noise = noise - lowpass(noise, 4)
    return noise * env(n, 0.001, 0.015) * 0.18


def bass(freq: float, length: float) -> np.ndarray:
    n = int(length * SR)
    tt = np.arange(n) / SR
    saw = 2 * ((tt * freq) % 1) - 1
    sig = lowpass(saw, 30) * 0.6 + np.sin(2 * np.pi * freq * tt) * 0.5
    return sig * env(n, 0.005, length * 0.9) * 0.55


def pad(freqs: list[float], length: float) -> np.ndarray:
    n = int(length * SR)
    tt = np.arange(n) / SR
    sig = np.zeros(n)
    for fr in freqs:
        for det in (-0.004, 0.0, 0.004):
            sig += 2 * ((tt * fr * (1 + det)) % 1) - 1
    sig = lowpass(sig, 60) / (len(freqs) * 3)
    fade = np.minimum(1, np.minimum(tt / 0.25, (length - tt) / 0.3))
    return sig * np.clip(fade, 0, 1) * 0.5


def pluck(freq: float, length: float = 0.35) -> np.ndarray:
    n = int(length * SR)
    tt = np.arange(n) / SR
    sig = np.sin(2 * np.pi * freq * tt) + 0.4 * np.sin(2 * np.pi * freq * 2 * tt)
    return sig * env(n, 0.002, 0.12) * 0.25


def whoosh(length: float = 0.5, rising: bool = True) -> np.ndarray:
    n = int(length * SR)
    tt = np.arange(n) / SR
    noise = rng.standard_normal(n)
    bright = noise - lowpass(noise, 24)
    shape = np.sin(np.pi * tt / length) ** 2
    mix = np.linspace(0.2, 1, n) if rising else np.linspace(1, 0.2, n)
    return (lowpass(noise, 24) * (1 - mix) + bright * mix) * shape * 0.35


def riser(length: float) -> np.ndarray:
    n = int(length * SR)
    tt = np.arange(n) / SR
    freq = 200 * (2 ** (3 * tt / length))
    tone = np.sin(2 * np.pi * np.cumsum(freq) / SR)
    noise = rng.standard_normal(n)
    noise = noise - lowpass(noise, 6)
    curve = (tt / length) ** 2
    return (tone * 0.12 + noise * 0.08) * curve


def impact() -> np.ndarray:
    n = int(1.4 * SR)
    tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(40 + 80 * np.exp(-tt * 12)) / SR) * np.exp(-tt * 3)
    crack = rng.standard_normal(n) * np.exp(-tt * 25)
    return boom * 0.9 + lowpass(crack, 3) * 0.4


def click() -> np.ndarray:
    n = int(0.025 * SR)
    noise = rng.standard_normal(n)
    return (noise - lowpass(noise, 3)) * env(n, 0.0005, 0.004) * 0.5


def key_tap() -> np.ndarray:
    n = int(0.03 * SR)
    tt = np.arange(n) / SR
    noise = rng.standard_normal(n)
    tone = np.sin(2 * np.pi * rng.uniform(1800, 2600) * tt)
    return (noise * 0.4 + tone * 0.3) * env(n, 0.0005, 0.006) * 0.35


def chime(freqs: list[float], length: float = 1.2) -> np.ndarray:
    n = int(length * SR)
    tt = np.arange(n) / SR
    sig = np.zeros(n)
    for i, fr in enumerate(freqs):
        sig += np.sin(2 * np.pi * fr * tt) * np.exp(-tt * (3 + i)) / (i + 1)
    return sig * env(n, 0.002, length) * 0.35


def pop(freq: float) -> np.ndarray:
    n = int(0.18 * SR)
    tt = np.arange(n) / SR
    sweep = freq * (1 + 0.8 * np.exp(-tt * 40))
    return np.sin(2 * np.pi * np.cumsum(sweep) / SR) * env(n, 0.001, 0.05) * 0.4


# ─── Music: A minor → F → C → G, 120 BPM ────────────────────────────────────
A2, F2, C3, G2 = 110.0, 87.31, 130.81, 98.0
CHORDS = [
    (A2, [220.0, 261.63, 329.63]),
    (F2, [174.61, 220.0, 261.63]),
    (C3, [261.63, 329.63, 392.0]),
    (G2, [196.0, 246.94, 293.66]),
]
ARP_STEPS = [0, 1, 2, 1, 2, 1, 0, 2]

# Hook (0 → brand reveal): low tension drone + heartbeat kicks.
drone = pad([55.0, 110.0, 164.81], MUSIC_IN + 0.2) * 0.9
add(drone, 0)
for beat_t in np.arange(0.37, MUSIC_IN - 0.2, BEAT * 2):
    add(kick(), beat_t, 0.55)

# Word hits in the hook scene.
for frame in (6, 22, 44, 62):
    add(pop(220 if frame != 22 else 140), t("hook", frame), 0.8)
add(riser(t("hook", 118) - t("hook", 70)), t("hook", 70), 1.0)
add(impact(), t("hook", 120), 1.0)

# Main groove.
bar_len = BEAT * 4
music_end = DURATION - 1.2
bar = 0
bt = MUSIC_IN
while bt < music_end:
    root, chord = CHORDS[bar % 4]
    add(pad(chord, bar_len), bt, 0.55)
    for b in range(4):
        beat_time = bt + b * BEAT
        if beat_time >= music_end:
            break
        add(kick(), beat_time, 0.7)
        if b in (1, 3):
            add(snare(), beat_time, 0.6)
        add(hat(), beat_time + BEAT / 2, 1.0, pan=0.3)
        add(hat(), beat_time + BEAT / 4, 0.5, pan=-0.3)
        add(bass(root, BEAT * 0.45), beat_time, 1.0)
        add(bass(root, BEAT * 0.4), beat_time + BEAT / 2, 0.7)
    for s, idx in enumerate(ARP_STEPS):
        at = bt + s * BEAT / 2
        if at < music_end:
            add(pluck(chord[idx] * 2), at, 0.7, pan=0.4 if s % 2 else -0.4)
    bt += bar_len
    bar += 1

# Final chord ring-out.
add(pad([220.0, 261.63, 329.63, 440.0], 1.6), music_end - 0.05, 0.8)
add(chime([880.0, 1318.5, 1760.0], 1.5), music_end, 0.6)

# ─── SFX synced to the animation ────────────────────────────────────────────
# Transitions.
for name, length in (("brand", 0.45), ("demo", 0.45), ("outputs", 0.45), ("cta", 0.5)):
    add(whoosh(length), start[name] / FPS - 0.12, 0.9)

# Brand logo reveal.
add(chime([523.25, 783.99, 1046.5, 1567.98], 1.6), t("brand", 6), 0.9)

# Demo: typing, click, forging riser.
IDEA_LEN = len("Most founders waste 6 months building features nobody asked for.")
for i in range(IDEA_LEN):
    frame = 30 + (170 - 30) * i / IDEA_LEN
    add(key_tap(), t("demo", 0) + frame / FPS + rng.uniform(-0.01, 0.01), 0.9, pan=rng.uniform(-0.2, 0.2))
add(click(), t("demo", 232), 1.2)
add(riser(t("demo", 320) - t("demo", 236)), t("demo", 236), 0.9)

# Output cards fly in.
for i, frame in enumerate((14, 44, 74, 104)):
    add(whoosh(0.25), t("outputs", frame) - 0.05, 0.5, pan=0.5)
    add(pop(440 * (1.25 ** i)), t("outputs", frame) + 0.08, 0.8)
add(chime([1318.5, 1975.5]), t("outputs", 300), 0.7)  # "Copied"

# CTA: price impact + cash chime, button whoosh.
add(impact(), t("cta", 26), 0.7)
add(chime([1046.5, 1318.5, 1567.98, 2093.0], 1.4), t("cta", 30), 0.8)
for i in range(3):
    add(pop(660 + i * 120), t("cta", 60 + i * 14), 0.5)
add(whoosh(0.35), t("cta", 115), 0.7)

# ─── Master: fade, soft-clip, normalize ─────────────────────────────────────
stereo = np.stack([left, right], axis=1)
tt = np.arange(N) / SR
fade = np.clip((DURATION - tt) / 0.6, 0, 1)
stereo *= fade[:, None]
stereo = np.tanh(stereo * 1.2)
stereo /= np.max(np.abs(stereo)) + 1e-9
stereo *= 0.89

out = Path(__file__).resolve().parent.parent / "public" / "soundtrack.wav"
out.parent.mkdir(parents=True, exist_ok=True)
pcm = (stereo * 32767).astype("<i2")
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"Wrote {out} ({DURATION:.1f}s)")
