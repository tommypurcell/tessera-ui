import SwiftUI

// Tessera preview screen (added for the library, not in the original project): FishStage full screen,
// with the koi chasing a target that loops a figure-eight every 9 s, so it swims on its own.
// Drag on the screen and your real finger takes over, as in the original.
// The original app's Xcode-style editor (KoiApp.swift, XcodeLook.swift) is left out.
let koiLoopSeconds = 9.0

func koiTarget(_ time: Double, _ size: CGSize) -> CGPoint {
  let a = time.truncatingRemainder(dividingBy: koiLoopSeconds) / koiLoopSeconds * 2 * .pi
  return CGPoint(x: size.width * (0.5 + 0.30 * sin(a) + 0.06 * sin(3 * a)),
                 y: size.height * (0.5 + 0.27 * sin(2 * a)))
}

struct KoiScreen: View {
  var body: some View {
    FishStage(finger: { time, size in koiTarget(time, size) })
      .ignoresSafeArea()
      .preferredColorScheme(.dark)
  }
}
