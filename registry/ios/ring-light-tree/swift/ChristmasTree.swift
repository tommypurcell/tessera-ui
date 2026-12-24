import SwiftUI

/// Wireframe Christmas tree: stacked ellipse rings grow into a cone, a star pops on top,
/// then red and green lights orbit each ring with a per-ring delay (index * -0.2s), and it loops.
/// SwiftUI take on @jh3yy's CSS Christmas tree.
struct ChristmasTree: View {
    private let rings = 10
    private let loop = 8.0

    var body: some View {
        TimelineView(.animation) { ctx in
            let t = (ctx.date.timeIntervalSinceReferenceDate / Reel.slow).truncatingRemainder(dividingBy: loop)
            Canvas { g, size in draw(g, size, t) }
                .background(Color(red: 0.07, green: 0.09, blue: 0.1))
        }
        .ignoresSafeArea()
    }

    private func ease(_ x: Double) -> Double { let c = min(max(x, 0), 1); return c * c * (3 - 2 * c) }

    private func draw(_ g: GraphicsContext, _ size: CGSize, _ t: Double) {
        let cx = size.width / 2, baseY = size.height * 0.86, treeH = size.height * 0.66
        let baseR = size.width * 0.46
        // lit for ~80% of the loop: rings spread up in 0.6 s, collapse in 0.6 s, no long holds
        let grow = ease(t / 0.6) * (1 - ease((t - 7.2) / 0.6))
        let starA = ease((t - 0.35) / 0.3) * (1 - ease((t - 7.0) / 0.25))
        let lightA = ease((t - 0.4) / 0.5) * (1 - ease((t - 6.9) / 0.35))
        for i in 0..<rings {
            let f = Double(i) / Double(rings - 1)             // 0 bottom, 1 top
            let r = baseR * (1 - f * 0.93)
            let y = baseY - treeH * f * grow
            let ring = Path(ellipseIn: CGRect(x: cx - r, y: y - r * 0.28, width: r * 2, height: r * 0.56))
            g.stroke(ring, with: .color(.white.opacity(0.22)), lineWidth: 1.2)
            // lights orbiting the ring
            let count = max(2, Int(7 * (1 - f * 0.6)))
            for k in 0..<count {
                let a = (Double(k) / Double(count)) * 2 * .pi + (t - Double(i) * 0.2) * 1.3
                let x = cx + cos(a) * r, yy = y + sin(a) * r * 0.28
                let front = sin(a) > 0 ? 1.0 : 0.55         // back lights dimmer
                let col: Color = (i + k) % 2 == 0 ? Color(red: 1, green: 0.55, blue: 0.5) : Color(red: 0.5, green: 1, blue: 0.6)
                let s = 6.0 + 3 * (1 - f)
                g.fill(Path(ellipseIn: CGRect(x: x - s * 2, y: yy - s * 2, width: s * 4, height: s * 4)),
                       with: .color(col.opacity(0.4 * lightA * front)))
                g.fill(Path(ellipseIn: CGRect(x: x - s, y: yy - s, width: s * 2, height: s * 2)),
                       with: .color(col.opacity(lightA * front)))
            }
        }
        // star outline
        let top = CGPoint(x: cx, y: baseY - treeH * grow - 28)
        var star = Path()
        for j in 0..<10 {
            let a = -Double.pi / 2 + Double(j) * .pi / 5
            let rr = j % 2 == 0 ? 17.0 : 7.5
            let pt = CGPoint(x: top.x + cos(a) * rr, y: top.y + sin(a) * rr)
            j == 0 ? star.move(to: pt) : star.addLine(to: pt)
        }
        star.closeSubpath()
        var glow = g
        glow.addFilter(.blur(radius: 4))
        glow.stroke(star, with: .color(Color(red: 1, green: 0.9, blue: 0.6).opacity(0.6 * starA)), lineWidth: 3)
        g.stroke(star, with: .color(Color(red: 1, green: 0.92, blue: 0.65).opacity(starA)), style: StrokeStyle(lineWidth: 1.8, lineJoin: .round))
    }
}

#Preview { ChristmasTree() }
