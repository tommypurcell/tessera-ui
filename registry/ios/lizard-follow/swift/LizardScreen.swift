import SwiftUI

// Tessera preview screen (added for the library, not in the original project): LizardStage full screen,
// led by a scripted finger that loops through 12 stops every 9.6 s (a closed Catmull-Rom curve, so the
// loop has no jump). Drag on the screen and your real finger takes over, as in the original.
// The original app's Xcode-style editor (LizardApp.swift, XcodeLook.swift) is left out.
let loopStops: [(Double, Double)] = [
  (0.80, 0.20), (0.24, 0.26), (0.14, 0.52), (0.50, 0.76), (0.84, 0.62), (0.62, 0.40),
  (0.22, 0.74), (0.40, 0.88), (0.80, 0.80), (0.84, 0.40), (0.50, 0.16), (0.32, 0.46),
]
let loopSeconds = 9.6

func loopFinger(_ time: Double, _ size: CGSize) -> CGPoint {
  let n = loopStops.count
  let u = time.truncatingRemainder(dividingBy: loopSeconds) / loopSeconds * Double(n)
  let k = Int(u) % n, f = u - Double(Int(u))
  let p0 = loopStops[(k + n - 1) % n], p1 = loopStops[k], p2 = loopStops[(k + 1) % n], p3 = loopStops[(k + 2) % n]
  func spline(_ a: Double, _ b: Double, _ c: Double, _ d: Double) -> Double {
    0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f)
  }
  return CGPoint(x: spline(p0.0, p1.0, p2.0, p3.0) * size.width,
                 y: spline(p0.1, p1.1, p2.1, p3.1) * size.height)
}

struct LizardScreen: View {
  var body: some View {
    LizardStage(finger: { time, size in loopFinger(time, size) })
      .background(.black)
      .ignoresSafeArea()
      .preferredColorScheme(.dark)
  }
}
