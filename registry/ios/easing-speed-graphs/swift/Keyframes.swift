import SwiftUI

/// Black grid of speed graphs, one per easing (Hold, Linear, Ease Ease, Ease In, Ease Out, ...). A yellow playhead sweeps
/// each graph while a blue dot slides along the top using that easing, looping every 2 s. Driven by one KeyframeAnimator.
/// SwiftUI take on @GradyEditor's keyframes reminder (After Effects speed-graph reference). iOS 17+.
struct Keyframes: View {
    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            VStack(spacing: 10) {
                KeyframeAnimator(initialValue: 0.0, repeating: true) { t in
                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 8) {
                        ForEach(KFEase.all, id: \.title) { KFCell(ease: $0, t: t) }
                    }
                } keyframes: { _ in
                    LinearKeyframe(1.0, duration: 2)
                }
                Text("2SEC / 30FPS").foregroundStyle(.yellow)
                    + Text("  AFTER EFFECTS ").foregroundStyle(.yellow)
                    + Text("SPEED").foregroundStyle(Color(red: 0.1, green: 0.65, blue: 0.95))
                    + Text(" GRAPH ").foregroundStyle(.white)
                    + Text("REFERENCE").foregroundStyle(.yellow)
            }
            .font(.system(size: 9, weight: .heavy))
            .padding(.horizontal, 14)
        }
    }
}

/// An easing: position over time u in 0...1, plus its label.
private struct KFEase {
    let title: String, position: (Double) -> Double

    /// Speed graph = slope of position, sampled and scaled to fit the box.
    func speed(_ u: Double) -> Double {
        let h = 0.004
        return (position(min(1, u + h)) - position(max(0, u - h))) / (min(1, u + h) - max(0, u - h))
    }

    static let all: [KFEase] = [
        KFEase(title: "HOLD") { $0 < 0.5 ? 0 : 1 },
        KFEase(title: "LINEAR") { $0 },
        KFEase(title: "EASE EASE") { $0 * $0 * (3 - 2 * $0) },
        KFEase(title: "EASE IN") { $0 * $0 * $0 },
        KFEase(title: "EASE OUT") { 1 - pow(1 - $0, 3) },
        KFEase(title: "SINE") { 0.5 - 0.5 * cos($0 * .pi) },
        KFEase(title: "QUINT OUT") { 1 - pow(1 - $0, 5) },
        KFEase(title: "EXPO IN OUT") { $0 == 0 ? 0 : $0 == 1 ? 1 : $0 < 0.5 ? pow(2, 20 * $0 - 10) / 2 : (2 - pow(2, -20 * $0 + 10)) / 2 },
        KFEase(title: "BACK OUT") { let c = 1.70158; return 1 + (c + 1) * pow($0 - 1, 3) + c * pow($0 - 1, 2) },
        KFEase(title: "BOUNCE") { u in
            let n = 7.5625, d = 2.75
            if u < 1 / d { return n * u * u }
            if u < 2 / d { let x = u - 1.5 / d; return n * x * x + 0.75 }
            if u < 2.5 / d { let x = u - 2.25 / d; return n * x * x + 0.9375 }
            let x = u - 2.625 / d; return n * x * x + 0.984375
        },
        KFEase(title: "STEPS") { floor($0 * 5) / 4 > 1 ? 1 : floor($0 * 5) / 4 },
        KFEase(title: "2SEC / 30FPS") { floor($0 * 60) / 60 },
    ]
}

private struct KFCell: View {
    let ease: KFEase, t: Double

    var body: some View {
        VStack(spacing: 4) {
            GeometryReader { geo in
                let w = geo.size.width
                // blue dot above the graph slides with the easing
                Circle().fill(Color(red: 0.1, green: 0.65, blue: 0.95)).frame(width: 9, height: 9)
                    .position(x: 4.5 + ease.position(t) * (w - 9), y: 5)
            }
            .frame(height: 12)
            ZStack {
                Canvas { ctx, size in
                    var grid = Path()
                    for i in 1..<8 { grid.move(to: CGPoint(x: size.width * Double(i) / 8, y: 0)); grid.addLine(to: CGPoint(x: size.width * Double(i) / 8, y: size.height)) }
                    for i in 1..<5 { grid.move(to: CGPoint(x: 0, y: size.height * Double(i) / 5)); grid.addLine(to: CGPoint(x: size.width, y: size.height * Double(i) / 5)) }
                    ctx.stroke(grid, with: .color(.white.opacity(0.1)), lineWidth: 0.5)
                    var curve = Path()
                    let peak = max(1.2, min(4, (0...100).map { ease.speed(Double($0) / 100) }.max() ?? 1))
                    for i in 0...120 {
                        let u = Double(i) / 120
                        let p = CGPoint(x: u * size.width, y: size.height * (1 - 0.05 - 0.9 * min(1, ease.speed(u) / peak)))
                        i == 0 ? curve.move(to: p) : curve.addLine(to: p)
                    }
                    ctx.stroke(curve, with: .color(.white.opacity(0.85)), lineWidth: 1.2)
                    var head = Path()
                    head.move(to: CGPoint(x: t * size.width, y: 0)); head.addLine(to: CGPoint(x: t * size.width, y: size.height))
                    ctx.stroke(head, with: .color(.yellow), lineWidth: 1.2)
                }
            }
            .frame(height: 62).background(Color(white: 0.1))
            .overlay(Rectangle().strokeBorder(.white.opacity(0.8), lineWidth: 1))
            Text(ease.title).font(.system(size: 9, weight: .heavy)).foregroundStyle(.white)
        }
    }
}

#Preview { Keyframes() }
