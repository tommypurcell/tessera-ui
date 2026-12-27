#!/bin/zsh
# Transcodes the finger-free Simulator recordings into the small, seamless screen-only loops used by /ios.
# Sources are the raw .mov files from scripts/ios/record-sim.sh (device resolution, finger dot hidden);
# outputs go to public/ios/<slug>.mp4 (+ .jpg poster). The iPhone frame is layered on in CSS
# (public/ios/frame/iphone.png from build-frame.py), so the videos hold only the screen.
#
# Loop points were found by comparing every frame with the start frame (scratch seam finder).
# Times below are in raw recording seconds. Apps built with SLOW = 2 run at half speed in the
# Simulator so no frames are dropped; speed 2 plays them back at real speed.
# Most apps are exact loops (one clock t), so start/end match to <0.4/255. Parallax carousel runs on
# async waits and its second fling lands a few points off, so it ends with a crossfade (xf > 0, raw s)
# taken while the screen is at rest.
#
# Usage: WORK=<dir with raw .mov> zsh scripts/ios/build-media.sh [slug ...]   (no slugs = every job)
set -euo pipefail
ROOT=${0:A:h:h:h}
OUT=$ROOT/public/ios
SRC=${WORK:-/tmp/tessera-ios-rec}
FF=ffmpeg; [[ -x /opt/homebrew/opt/ffmpeg-full/bin/ffmpeg ]] && FF=/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg
mkdir -p $OUT
W=540; H=1174   # 2x of the largest phone on the site (270 pt screen)

# slug | speed | start | end | crossfade (raw s) | crf | poster at (output s from start)
jobs=(
  "parallax-carousel|2|3.20|35.00|0.8|27|1.5"
  "thinking-orb|2|3.50|47.70|0|27|14"
  "tilt-parallax-card|2|3.50|35.483|0|27|3"
  "lock-screen|2|3.50|35.05|0|27|6"
  "glass-card|1|7.00|23.017|0|31|2"
  "liquid-tab-bar|1|3.50|10.90|0|24|1"
  "dock-magnify|2|3.50|35.483|0|27|3"
  "jelly-button|2|3.50|35.50|0|27|3"
  "hinge-split-view|2|4.00|25.82|0|23|3.5"
  "glitter-foil-sticker|2|4.00|18.40|0|23|6.3"
  "swipe-dial-duration|2|4.00|26.00|0|23|9.3"
  "origin-morph-panel|2|17.50|26.50|0|23|1.8"
  "voice-mood-capsule|2|4.00|20.00|0|23|4.8"
)

for job in $jobs; do
  IFS='|' read -r slug speed start end xf crf poster <<< "$job"
  (( $# == 0 )) || [[ " $* " == *" $slug "* ]] || continue
  src=$SRC/$slug.mov
  base="scale=${W}:${H}:flags=lanczos,setsar=1"
  tail_="setpts=PTS/${speed},fps=30,format=yuv420p"
  if [[ $xf == 0 ]]; then
    graph="[0:v]trim=start=${start}:end=${end},setpts=PTS-STARTPTS,${base},${tail_}[v]"
  else
    # body = (start+xf .. end), then tail (end .. end+xf) dissolves into head (start .. start+xf)
    graph="[0:v]${base},fps=60,split=3[a][b][c];\
[a]trim=start=$((start + xf)):end=${end},setpts=PTS-STARTPTS[body];\
[b]trim=start=${end}:end=$((end + xf)),setpts=PTS-STARTPTS[tail];\
[c]trim=start=${start}:end=$((start + xf)),setpts=PTS-STARTPTS[head];\
[tail][head]xfade=transition=fade:duration=${xf}:offset=0[blend];\
[body][blend]concat=n=2:v=1:a=0,${tail_}[v]"
  fi
  $FF -y -v error -i "$src" -an -filter_complex "$graph" -map '[v]' \
    -c:v libx264 -preset slow -crf $crf -profile:v high -pix_fmt yuv420p -movflags +faststart "$OUT/$slug.mp4"
  # Poster from the finished loop: raw Simulator recordings are variable frame rate (no frames while the
  # screen is still), so seeking the raw file can land on a later frame.
  $FF -y -v error -ss $poster -i "$OUT/$slug.mp4" -frames:v 1 -q:v 3 "$OUT/$slug.jpg"
  printf '%-20s %6s KB  %ss\n' $slug $(( $(stat -f %z "$OUT/$slug.mp4") / 1024 )) \
    $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$slug.mp4")
done
