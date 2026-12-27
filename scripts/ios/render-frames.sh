#!/bin/zsh
# Renders a registry/ios piece frame by frame with SwiftUI's ImageRenderer on macOS and encodes a 60 fps loop.
# For pieces whose demo view is a pure function of time (`View(time: t)`), this is exact: no Simulator,
# no dropped or variable-rate frames, and the loop is seamless when `seconds` is the demo's period.
# The piece's Swift must compile for macOS too (plain SwiftUI, no UIKit). Pro Swift must be present (pnpm pro:fetch).
#
# Usage: zsh scripts/ios/render-frames.sh <slug> <view expression using t> <seconds> <width pt> <height pt> <scale> <crf>
#   e.g. zsh scripts/ios/render-frames.sh hinge-split-view 'DualScreenDeviceDemo(time: t)' 13 720 540 1.5 30
# Writes public/ios/<slug>.mp4 and a .jpg poster (POSTER seconds, default 0).
set -euo pipefail
slug=$1 view=$2 seconds=$3 width=$4 height=$5 scale=$6 crf=$7
ROOT=${0:A:h:h:h}
OUT=$ROOT/public/ios
FF=ffmpeg; [[ -x /opt/homebrew/opt/ffmpeg-full/bin/ffmpeg ]] && FF=/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg
WORK=$(mktemp -d -t tessera-render)
trap 'rm -rf $WORK' EXIT

cat > $WORK/main.swift <<SWIFT
import SwiftUI
import AppKit

@MainActor func renderFrames() {
    let framesPerSecond = 60.0
    let frameCount = Int(($seconds * framesPerSecond).rounded())
    let pixelWidth = Int(($width * $scale).rounded()), pixelHeight = Int(($height * $scale).rounded())
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
    let output = FileHandle.standardOutput
    for frameIndex in 0..<frameCount {
        let t = Double(frameIndex) / framesPerSecond
        let renderer = ImageRenderer(content: $view.frame(width: $width, height: $height).environment(\.colorScheme, .light))
        renderer.scale = $scale
        guard let image = renderer.cgImage,
              let context = CGContext(data: nil, width: pixelWidth, height: pixelHeight, bitsPerComponent: 8, bytesPerRow: pixelWidth * 4,
                                      space: colorSpace, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
        else { fatalError("frame \(frameIndex) did not render") }
        context.draw(image, in: CGRect(x: 0, y: 0, width: pixelWidth, height: pixelHeight))
        output.write(Data(bytes: context.data!, count: pixelWidth * pixelHeight * 4))
    }
}

@main struct FrameRenderer { @MainActor static func main() { renderFrames() } }
SWIFT

swiftc -O -parse-as-library -target arm64-apple-macos14 -o $WORK/render $ROOT/registry/ios/$slug/swift/*.swift $WORK/main.swift 2>&1 | grep -v warning: || true
[[ -x $WORK/render ]] || { echo "build failed"; exit 1; }
pixel_width=$(printf '%.0f' $(( width * scale ))); pixel_height=$(printf '%.0f' $(( height * scale )))
$WORK/render | $FF -y -v error -f rawvideo -pix_fmt bgra -s ${pixel_width}x${pixel_height} -r 60 -i - \
  -c:v libx264 -preset slow -crf $crf -profile:v high -pix_fmt yuv420p -movflags +faststart "$OUT/$slug.mp4"
$FF -y -v error -ss ${POSTER:-0} -i "$OUT/$slug.mp4" -frames:v 1 -q:v 3 "$OUT/$slug.jpg"
printf '%-20s %6s KB  %ss  %sx%s\n' $slug $(( $(stat -f %z "$OUT/$slug.mp4") / 1024 )) \
  $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$slug.mp4") $pixel_width $pixel_height
