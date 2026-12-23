#!/bin/zsh
# Transcodes the source recordings into the small, seamless screen-only loops used by /ios.
# Sources are read-only (Motion Lab reels and SwiftUI-Styles-Figma raw Simulator recordings);
# outputs go to public/ios/<slug>.mp4 (+ .jpg poster). The iPhone frame is layered on in CSS
# (public/ios/frame/iphone.png from build-frame.py), so the videos hold only the screen.
#
# Loop points were found by comparing every frame with the start frame (scratch seam finder):
# the Motion Lab apps are written as exact loops (one clock t), so start/end below match to <0.3/255.
# Clips with no natural seam (xf > 0) end with a crossfade back into their first frames.
#
# Usage: zsh scripts/ios/build-media.sh   (paths below assume Tommy's Mac layout)
set -euo pipefail
ROOT=${0:A:h:h:h}
OUT=$ROOT/public/ios
ML=$HOME/Documents/motion-lab/SwiftUI
SF="$HOME/Documents/ios apps/SwiftUI-Styles-Figma/previews"
FF=ffmpeg; [[ -x /opt/homebrew/opt/ffmpeg-full/bin/ffmpeg ]] && FF=/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg
mkdir -p $OUT
W=540; H=1174   # 2x of the largest phone on the site (270 pt screen)

# Motion Lab reels put the Simulator screen at 227,321 626x1360 of a 1080x1920 canvas.
REEL="crop=626:1360:227:321,"
RAW=""

# slug | source | crop | start | end | crossfade seconds | crf | poster at (s from start)
jobs=(
  "parallax-carousel|$ML/ParallaxCarousel/preview.mp4|$REEL|0.10|16.23|0|27|3"
  "thinking-orb|$ML/ThinkingDotOrb/preview.mp4|$REEL|0|22.07|0|27|14"
  "tilt-parallax-card|$ML/TiltParallax/preview.mp4|$REEL|0.10|15.97|0|27|3"
  "lock-screen|$ML/LockScreen/preview.mp4|$REEL|0.10|15.83|0|27|6"
  "glass-card|$ML/GlassCardAndCylinder/preview.mp4|$REEL|4.20|19.77|0|31|2"
  "liquid-tab-bar|$SF/SwiftUI-Meniscus-TabBar-demo.mp4|$RAW|0.90|6.90|0|24|1"
  "koi|$SF/SwiftUI-Fish-demo.mp4|$RAW|5.50|14.50|0.6|27|2"
  "particle-heart|$SF/SwiftUI-Heart-demo.mp4|$RAW|12.50|30.00|0.8|26|9"
)

for job in $jobs; do
  IFS='|' read -r slug src crop start end xf crf poster <<< "$job"
  base="${crop}scale=${W}:${H}:flags=lanczos,fps=30,format=yuv420p,setsar=1"
  if [[ $xf == 0 ]]; then
    graph="[0:v]trim=start=${start}:end=${end},setpts=PTS-STARTPTS,${base}[v]"
  else
    # body = (start+xf .. end), then tail (end .. end+xf) dissolves into head (start .. start+xf)
    graph="[0:v]${base},split=3[a][b][c];\
[a]trim=start=$((start + xf)):end=${end},setpts=PTS-STARTPTS[body];\
[b]trim=start=${end}:end=$((end + xf)),setpts=PTS-STARTPTS[tail];\
[c]trim=start=${start}:end=$((start + xf)),setpts=PTS-STARTPTS[head];\
[tail][head]xfade=transition=fade:duration=${xf}:offset=0[blend];\
[body][blend]concat=n=2:v=1:a=0[v]"
  fi
  $FF -y -v error -i "$src" -an -filter_complex "$graph" -map '[v]' \
    -c:v libx264 -preset slow -crf $crf -profile:v high -pix_fmt yuv420p -movflags +faststart "$OUT/$slug.mp4"
  $FF -y -v error -ss $((start + poster)) -i "$src" -frames:v 1 \
    -vf "${crop}scale=${W}:${H}:flags=lanczos" -q:v 3 "$OUT/$slug.jpg"
  printf '%-20s %6s KB  %ss\n' $slug $(( $(stat -f %z "$OUT/$slug.mp4") / 1024 )) \
    $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$slug.mp4")
done
