#!/usr/bin/env bash
# Re-renders frames flagged by qa-glitches.py one by one (stills render cleanly)
# and rebuilds the video with the original audio. Loops until QA passes.
# Usage: scripts/repair-frames.sh out/render-raw.mp4 out/render-fixed.mp4
set -euo pipefail
IN="$1"; OUT="$2"
WORK="$(mktemp -d)"
BROWSER=(--browser-executable=/opt/pw-browsers/chromium --chrome-mode=chrome-for-testing --gl=swangle --log=error)
ffmpeg -v error -i "$IN" -vsync 0 "$WORK/%05d.png"
ffmpeg -v error -i "$IN" -vn -c:a copy "$WORK/audio.aac"
cp "$IN" "$WORK/current.mp4"
for pass in 1 2 3 4; do
  if QA="$(python3 scripts/qa-glitches.py "$WORK/current.mp4")"; then echo "$QA"; break; fi
  echo "$QA" | grep -v BAD_FRAMES
  BAD="$(echo "$QA" | sed -n 's/^BAD_FRAMES=//p')"
  echo "pass $pass: re-rendering frames $BAD"
  for f in ${BAD//,/ }; do
    npx remotion still src/index.ts HookForgePromo "$WORK/$(printf %05d $((f + 1))).png" --frame="$f" "${BROWSER[@]}"
  done
  ffmpeg -v error -y -framerate 60 -i "$WORK/%05d.png" -i "$WORK/audio.aac" -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -c:a copy -shortest "$WORK/current.mp4"
done
cp "$WORK/current.mp4" "$OUT"
rm -rf "$WORK"
