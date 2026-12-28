#!/bin/zsh
# Re-records the library loops in the iOS Simulator with the scripted finger dot hidden.
# The finger dot stays in the X clips; for the library we copy each project to a temp folder,
# swap FingerDot for an invisible view (the demos are a function of time, so nothing else changes),
# build, run and record the screen. Sources are never modified.
#
# Usage: zsh scripts/ios/record-sim.sh [slug ...]   → $WORK/<slug>.mov (raw, device resolution)
# Then:  zsh scripts/ios/build-media.sh             (crops loops from the raw recordings)
set -euo pipefail
WORK=${WORK:-/tmp/tessera-ios-rec}
ML=$HOME/Documents/motion-lab/SwiftUI
SF="$HOME/Documents/ios apps/SwiftUI-Styles-Figma"
mkdir -p $WORK

# slug | project dir | scheme | launch args | seconds to record (wall clock) | root view
# Project dir "registry" builds registry/ios/<slug>/swift/ inside scripts/ios/registry-app (scheme TesseraDemo),
# with a generated @main that shows the root view. Pro Swift must be present (pnpm pro:fetch).
# hinge-split-view is not recorded here: it is rendered frame by frame (scripts/ios/render-frames.sh).
jobs=(
  "parallax-carousel|$ML/ParallaxCarousel|ParallaxCarousel||40"
  "thinking-orb|$ML/ThinkingDotOrb|ThinkingDotOrb||52"
  "tilt-parallax-card|$ML/TiltParallax|TiltParallax||38"
  "lock-screen|$ML/LockScreen|LockScreen||38"
  "glass-card|$ML/GlassCardAndCylinder|GlassCardAndCylinder|-demo|26"
  "liquid-tab-bar|$ML/LiquidTabBar|LiquidTabBar|-demo|20"
  "dock-magnify|$SF/DockMagnifyProof|DockMagnifyProof||38"
  "jelly-button|$SF/JellyButtonProof|JellyButtonProof||38"
  "glitter-foil-sticker|registry|TesseraDemo|-slow 2|30|GlitterFoilSticker"
  "swipe-dial-duration|registry|TesseraDemo|-slow 2|34|SwipeDialDuration"
  "origin-morph-panel|registry|TesseraDemo|-slow 2|30|OriginMorphPanel"
  "voice-mood-capsule|registry|TesseraDemo|-slow 2|34|VoiceMoodCapsule"
)
REPO=${0:A:h:h:h}

UDID=$(xcrun simctl list devices | grep "Tessera-Rec (" | grep -oE '[0-9A-F-]{36}' | head -1 || true)
if [[ -z $UDID ]]; then
  UDID=$(xcrun simctl create Tessera-Rec com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro com.apple.CoreSimulator.SimRuntime.iOS-26-5)
fi
xcrun simctl boot $UDID 2>/dev/null || true
xcrun simctl bootstatus $UDID -b >/dev/null
xcrun simctl status_bar $UDID override --time "9:41" --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 --dataNetwork wifi

for job in $jobs; do
  IFS='|' read -r slug dir scheme args secs view <<< "$job"
  (( $# == 0 )) || [[ " $* " == *" $slug "* ]] || continue
  echo "== $slug"
  p=$WORK/src/$slug; rm -rf $p; mkdir -p ${p:h}
  if [[ $dir == registry ]]; then
    mkdir -p $p/App; cp $REPO/scripts/ios/registry-app/project.yml $p/
    cp $REPO/registry/ios/$slug/swift/* $p/App/
    printf 'import SwiftUI\n\n@main\nstruct DemoApp: App {\n    var body: some Scene { WindowGroup { %s().ignoresSafeArea() } }\n}\n' $view > $p/App/DemoApp.swift
  else
    cp -R "$dir" $p; rm -rf $p/*.xcodeproj(N) $p/preview.*(N)
  fi
  # Hide the finger dot.
  python3 - $p <<'PY'
import sys, pathlib, re
root = pathlib.Path(sys.argv[1]); hits = 0
for f in root.rglob('*.swift'):
    s = f.read_text(); o = s
    s = s.replace('struct FingerDot: View {', 'struct FingerDot: View { var body: some View { Color.clear.frame(width: 1, height: 1) } }\nstruct _HiddenFingerDot: View {', 1)
    s = s.replace('.overlay(alignment: .topLeading) { fingerDot }', '.overlay(alignment: .topLeading) { fingerDot.hidden() }')   # LiquidTabBar
    s = re.sub(r'(\.scaleEffect\(\(demo\?\.press \?\? iv\?\.press \?\? false\) \? 0\.85 : 1\)\s*\.position\(f\))', r'\1.hidden()', s)   # GlassCard
    if s != o: f.write_text(s); hits += 1
print('patched files:', hits)
assert hits, 'no finger dot found'
PY
  (cd $p && xcodegen -q >/dev/null)
  xcodebuild -project $p/$scheme.xcodeproj -scheme $scheme -destination "id=$UDID" -derivedDataPath $WORK/dd/$slug -jobs ${JOBS:-4} \
    CODE_SIGNING_ALLOWED=NO build -quiet 2>&1 | grep -E "error:" && exit 1
  app=$(find $WORK/dd/$slug/Build/Products -name "*.app" -maxdepth 2 | head -1)
  bundle=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' $app/Info.plist)
  xcrun simctl uninstall $UDID $bundle 2>/dev/null || true
  xcrun simctl install $UDID $app
  # Record from before launch so one-shot demos are captured whole; build-media.sh trims to the loop.
  xcrun simctl io $UDID recordVideo --codec=h264 --force $WORK/$slug.mov 2>/dev/null &
  rec=$!
  sleep 2
  xcrun simctl launch --terminate-running-process $UDID $bundle ${=args} >/dev/null
  sleep $secs
  kill -INT $rec; wait $rec 2>/dev/null || true
  xcrun simctl terminate $UDID $bundle || true
  rm -rf $WORK/dd/$slug
done
echo "raw recordings in $WORK"
