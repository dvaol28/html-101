"""
Re-cuts the Epidemic Sound edit (scratch copy) so the drop lands exactly on
the brand reveal (3.40s) and the track still ends at 22.0s.

  hook  : edit[0 : 3.0] with a short fade, then silence (breath before the drop)
  body  : edit[drop : end], with one bar repeated (bar-aligned) to fill time
  end   : trimmed to 22.0s with a 0.35s fade

Usage: python3 scripts/fit-music.py <epidemic_edit.wav> public/music.wav
"""
import subprocess
import sys
import wave

import numpy as np

SRC, DST = sys.argv[1], sys.argv[2]
SR = 48000
REVEAL = 3.40
TOTAL = 22.0
BAR = 60 / 116 * 4  # 116 BPM

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", SRC, "-ac", "2", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype="<i2").reshape(-1, 2).astype(float) / 32768

mono = np.abs(x).mean(axis=1)
start = int(3.2 * SR)
silent_end = start + np.argmax(mono[start:] > 0.02)
drop = silent_end / SR
print(f"drop onset in edit: {drop:.3f}s")


def fade(sig: np.ndarray, fin: float = 0.0, fout: float = 0.0) -> np.ndarray:
    sig = sig.copy()
    if fin:
        n = int(fin * SR)
        sig[:n] *= np.linspace(0, 1, n)[:, None]
    if fout:
        n = int(fout * SR)
        sig[-n:] *= np.linspace(1, 0, n)[:, None]
    return sig


def seg(a: float, b: float) -> np.ndarray:
    return x[int(round(a * SR)) : int(round(b * SR))]


hook = fade(seg(0, 3.0), fout=0.12)
breath = np.zeros((int(REVEAL * SR) - len(hook), 2))
ins = drop + 5 * BAR  # bar line where one bar gets repeated
body = np.concatenate([
    fade(seg(drop - 0.004, ins), fout=0.006),
    fade(seg(ins - BAR, ins), fin=0.006, fout=0.006),
    fade(seg(ins, len(x) / SR), fin=0.006),
])
out = np.concatenate([hook, breath, body])
n = int(TOTAL * SR)
if len(out) < n:
    out = np.concatenate([out, np.zeros((n - len(out), 2))])
out = fade(out[:n], fout=0.35)

with wave.open(DST, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype("<i2").tobytes())
print(f"wrote {DST}: {len(out) / SR:.3f}s, drop at {REVEAL:.2f}s, body overflow trimmed {max(0, (len(hook) + len(breath) + len(body)) / SR - TOTAL):.2f}s")
