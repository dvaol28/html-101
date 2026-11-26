"""
Flags render glitches: single frames that differ sharply from both neighbours
while the neighbours match each other (corrupted/tiled compositor frames).

Usage: python3 scripts/qa-glitches.py out/render-raw.mp4
Exit code 1 when suspicious frames are found (they are printed as frame numbers).
"""
import subprocess
import sys

import numpy as np

path = sys.argv[1]
W, H = 108, 192
raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
    capture_output=True, check=True,
).stdout
frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W).astype(np.float32)


def diff(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.mean(np.abs(a - b)))


bad = []
n = len(frames)
for i in range(1, n - 1):
    d_prev = diff(frames[i], frames[i - 1])
    for span in (1, 2):  # catches glitches lasting one or two frames
        j = i + span
        if j >= n:
            continue
        d_next = diff(frames[i], frames[j])
        d_skip = diff(frames[i - 1], frames[j])
        # a glitch stands out from both sides much more than the motion across it
        if min(d_prev, d_next) > 6 and min(d_prev, d_next) > 2.5 * (d_skip + 1):
            for g in range(i, j):
                if g not in [b[0] for b in bad]:
                    bad.append((g, round(d_prev, 1), round(d_next, 1), round(d_skip, 1)))
            break
bad.sort()

print(f"frames analysed: {len(frames)}")
if bad:
    print("suspicious frames (frame, diff_prev, diff_next, diff_across):")
    for b in bad:
        print("  ", b)
    print("BAD_FRAMES=" + ",".join(str(b[0]) for b in bad))
    sys.exit(1)
print("no isolated glitch frames found")
