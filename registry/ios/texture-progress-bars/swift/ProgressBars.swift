import SwiftUI

/// Six progress bars filling 0 to 100% on a loop: Ember, Ocean, Hex, Grass, Smoke (@sucodeee's metalforge set)
/// plus the black liquid-drop loader from @Inncoder_. SwiftUI (Canvas) take on both posts.
struct ProgressBars: View {
    private let run = 5.2, cycle = 6.6   // fill seconds, full loop seconds (hold + fade at the end)

    var body: some View {
        TimelineView(.animation) { ctx in
            let t = ctx.date.timeIntervalSinceReferenceDate / Reel.slow
            VStack(spacing: 12) {
                ForEach(Array(Kind.allCases.enumerated()), id: \.offset) { i, kind in
                    let lt = (t + Double(i) * 1.1).truncatingRemainder(dividingBy: cycle)
                    let p = min(lt / run, 1)
                    let fade = lt > cycle - 0.4 ? max(0, (cycle - lt) / 0.4) : 1
                    BarCard(kind: kind, t: t, p: p, fade: fade)
                }
            }
            .padding(.horizontal, 16)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(DotGrid().background(Color(red: 0.945, green: 0.945, blue: 0.96)))
        }
        .ignoresSafeArea()
    }
}

private enum Kind: CaseIterable { case ember, ocean, hex, grass, smoke, drops }

private struct DotGrid: View {
    var body: some View {
        Canvas { c, size in
            for x in stride(from: 8.0, to: size.width, by: 16) {
                for y in stride(from: 8.0, to: size.height, by: 16) {
                    c.fill(Path(ellipseIn: CGRect(x: x, y: y, width: 1.5, height: 1.5)), with: .color(.black.opacity(0.07)))
                }
            }
        }
    }
}

private struct BarCard: View {
    let kind: Kind, t: Double, p: Double, fade: Double

    var body: some View {
        let height: CGFloat = kind == .drops ? 150 : 105
        ZStack {
            Canvas { c, size in draw(&c, size) }
            if kind == .drops {
                Text("\(Int(p * 100))%").font(.system(size: 17, weight: .medium)).foregroundStyle(Color(white: 0.55)).offset(y: 5)
            } else {
                HStack(alignment: .bottom) {
                    VStack(alignment: .leading, spacing: 5) {
                        Text("SYNCING LIBRARY").font(.system(size: 21, weight: .bold)).foregroundStyle(.white)
                        Text("PREPARING YOUR FILES").font(.system(size: 10.5, weight: .semibold)).tracking(1.8)
                            .foregroundStyle(Color(white: 0.5))
                    }
                    Spacer()
                    Text("\(Int(p * 100))%").font(.system(size: 30, weight: .semibold)).monospacedDigit().foregroundStyle(.white)
                }
                .padding(.horizontal, 24).padding(.bottom, 16)
                .frame(maxHeight: .infinity, alignment: .bottom)
            }
        }
        .frame(height: height)
        .background(background)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
    }

    private var background: Color {
        switch kind {
        case .ember: return Color(red: 0.07, green: 0.02, blue: 0.01)
        case .ocean: return Color(white: 0.115)
        case .hex: return Color(red: 0.08, green: 0.03, blue: 0.14)
        case .grass: return Color(red: 0.07, green: 0.08, blue: 0.06)
        case .smoke: return Color(red: 0.07, green: 0.06, blue: 0.1)
        case .drops: return .white
        }
    }

    // MARK: drawing

    private func draw(_ c: inout GraphicsContext, _ size: CGSize) {
        let w = size.width, h = size.height
        let amp = 14.0
        let base = -amp + p * (w + 2 * amp)   // leading edge: fully off-screen at 0%, fully covering at 100%
        c.opacity = fade
        switch kind {
        case .ember:
            let edge = { (y: Double) in base + sin(y * 0.55 + t * 5) * 5 + sin(y * 1.3 - t * 7) * 3 + sin(y * 0.17 + t) * 6 }
            c.fill(fillPath(edge, w, h), with: grad([(0.0, rgb(0.07, 0.02, 0.01)), (0.55, rgb(0.3, 0.05, 0.01)), (0.9, rgb(0.95, 0.35, 0.08)), (1, rgb(1, 0.6, 0.25))], base - w * 0.75, base, h))
            for i in 0..<16 {   // bright streaks flaring back from the edge
                let y = Double(i) / 15 * h, len = 18 + 26 * abs(sin(Double(i) * 3.1 + t * 3))
                let r = CGRect(x: edge(y) - len, y: y, width: len, height: 2)
                c.fill(Path(r), with: .linearGradient(Gradient(colors: [.clear, rgb(1, 0.55, 0.2).opacity(0.7)]), startPoint: CGPoint(x: r.minX, y: 0), endPoint: CGPoint(x: r.maxX, y: 0)))
            }
        case .ocean:
            let edge = { (y: Double) in base + sin(y * 0.14 + t * 3) * 7 + sin(y * 0.33 - t * 4.5) * 3.5 }
            let path = fillPath(edge, w, h)
            c.fill(path, with: grad([(0, rgb(0.01, 0.03, 0.14)), (0.5, rgb(0.03, 0.2, 0.7)), (0.85, rgb(0.1, 0.5, 1)), (1, rgb(0.35, 0.95, 1))], base - w * 0.6, base, h))
            c.drawLayer { l in
                l.addFilter(.blur(radius: 5))
                l.stroke(path, with: .color(rgb(0.5, 1, 1).opacity(0.7)), lineWidth: 4)
            }
        case .hex:
            let r = 6.2, dx = 13.6, dy = 11.8
            for row in 0..<Int(h / dy) + 2 {
                for col in 0..<Int(w / dx) + 2 {
                    let x = Double(col) * dx + (row % 2 == 0 ? 0 : dx / 2), y = Double(row) * dy
                    let k = min(1, max(0, (base - x) / 26 + 0.15))
                    guard k > 0 else { continue }
                    let a = 0.65 + 0.35 * sin(t * 2.2 + x * 0.07 + y * 0.1)
                    let col2 = (col + row * 3) % 3 == 0 ? rgb(0.88, 0.62, 1) : rgb(0.5, 0.33, 0.98)
                    var hex = Path()
                    for s in 0..<6 {
                        let ang = Double.pi / 3 * Double(s) + .pi / 6
                        let pt = CGPoint(x: x + cos(ang) * r * k, y: y + sin(ang) * r * k)
                        s == 0 ? hex.move(to: pt) : hex.addLine(to: pt)
                    }
                    hex.closeSubpath()
                    c.fill(hex, with: .color(col2.opacity(a)))
                }
            }
        case .grass:
            let cell = 3.0
            for cx in 0..<Int(w / cell) {
                for cy in 0..<Int(h / cell) {
                    let x = Double(cx) * cell
                    let d = pow(min(1, max(0, (base - x) / (w * 0.55))), 0.8)
                    let n = hash(cx, cy, Int(t * 6) % 4)
                    guard n < d * 0.95 else { continue }
                    let g = hash(cy, cx, 7)
                    c.fill(Path(CGRect(x: x, y: Double(cy) * cell, width: 2, height: 2)),
                           with: .color(rgb(0.45 + 0.2 * g, 0.78 + 0.15 * g, 0.12 + 0.1 * g)))
                }
            }
        case .smoke:
            let edge = { (y: Double) in base + sin(y * 0.08 + t * 1.5) * 10 }
            c.drawLayer { l in
                l.addFilter(.blur(radius: 16))
                l.fill(fillPath(edge, w, h), with: grad([(0, rgb(0.1, 0.05, 0.2)), (0.5, rgb(0.35, 0.18, 0.7)), (0.85, rgb(0.8, 0.5, 1)), (1, rgb(1, 0.75, 1))], base - w * 0.5, base, h))
                for i in 0..<5 {   // slow purple smoke puffs drifting inside the fill
                    let px = base - 20 - Double(i) * 26 + sin(t * 0.8 + Double(i)) * 14
                    let py = h * (0.5 + 0.4 * sin(t * 0.6 + Double(i) * 1.7))
                    l.fill(Path(ellipseIn: CGRect(x: px - 28, y: py - 24, width: 56, height: 48)), with: .color(rgb(0.5, 0.25, 0.9).opacity(0.5)))
                }
            }
        case .drops:
            drawDrops(&c, size)
        }
    }

    private func drawDrops(_ c: inout GraphicsContext, _ size: CGSize) {
        let cx = size.width / 2, bottom = size.height - 14, tankH = 112.0, tankW = 56.0
        let level = p == 0 ? 0 : max(9, tankH * p)
        let surface = bottom - level
        let active = 1 - Reel.smoothstep(min(1, max(0, (p - 0.92) / 0.08)))   // drip retracts near 100%
        c.addFilter(.alphaThreshold(min: 0.5, color: .black))
        c.addFilter(.blur(radius: 5))
        c.drawLayer { l in
            func dot(_ x: Double, _ y: Double, _ r: Double) {
                l.fill(Path(ellipseIn: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2)), with: .color(.black))
            }
            if level > 0 {
                l.fill(Path(roundedRect: CGRect(x: cx - tankW / 2, y: surface, width: tankW, height: level), cornerRadius: 26), with: .color(.black))
            }
            guard p > 0, p < 1 else { return }
            l.fill(Path(ellipseIn: CGRect(x: cx - 22 * active, y: -16, width: 44 * active, height: 30 * active)), with: .color(.black))
            for i in 0..<5 {   // falling drops
                let tau = (t * 1.0 + Double(i) * 0.2).truncatingRemainder(dividingBy: 1)
                let y = 8 + (surface - 8) * tau * tau
                dot(cx + sin(Double(i) * 2.3) * 7, y, (4 + Double(i % 3) * 1.6) * active)
            }
            let thick = active * Reel.smoothstep(min(1, max(0, (p - 0.4) / 0.2)))   // the stream joins the drip to the tank
            if thick > 0.02 {
                for y in stride(from: 0.0, to: surface, by: 4) {
                    dot(cx + sin(y * 0.05 + t * 2) * 6, y, (4 + 4 * sin(y * 0.12 - t * 4) * 0.5 + 2) * thick)
                }
            }
        }
    }

    // MARK: helpers

    private func fillPath(_ edge: (Double) -> Double, _ w: Double, _ h: Double) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: -40, y: 0))
        for y in stride(from: 0.0, through: h, by: 2) { path.addLine(to: CGPoint(x: edge(y), y: y)) }
        path.addLine(to: CGPoint(x: -40, y: h))
        path.closeSubpath()
        return path
    }

    private func grad(_ stops: [(Double, Color)], _ x0: Double, _ x1: Double, _ h: Double) -> GraphicsContext.Shading {
        .linearGradient(Gradient(stops: stops.map { .init(color: $0.1, location: $0.0) }),
                        startPoint: CGPoint(x: x0, y: 0), endPoint: CGPoint(x: x1, y: 0))
    }

    private func rgb(_ r: Double, _ g: Double, _ b: Double) -> Color { Color(red: r, green: g, blue: b) }

    private func hash(_ a: Int, _ b: Int, _ s: Int) -> Double {
        var x = UInt32(truncatingIfNeeded: a &* 73856093 ^ b &* 19349663 ^ s &* 83492791)
        x = (x ^ (x >> 13)) &* 1274126177
        return Double((x ^ (x >> 16)) & 0xFFFF) / 65535
    }
}

#Preview { ProgressBars() }
