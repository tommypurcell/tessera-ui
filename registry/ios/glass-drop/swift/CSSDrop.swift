import SwiftUI

/// Pure CSS drop: a 150px glass blob made only from border-radius, inset box-shadows and two white
/// highlights, on light grey. It floats and squishes gently; drag to push it around.
/// SwiftUI take on @NanouuSymeon's "Pure CSS drop".
struct CSSDrop: View {
    @State private var drag = CGSize.zero

    var body: some View {
        ZStack {
            Color(red: 0.878, green: 0.878, blue: 0.878).ignoresSafeArea()
            TimelineView(.animation) { ctx in
                let t = ctx.date.timeIntervalSinceReferenceDate
                Canvas { g, size in
                    let k = min(size.width / 150 * 0.62, 2.0)
                    g.translateBy(x: size.width / 2 + drag.width, y: size.height / 2 + drag.height + sin(t * 1.3) * 8)
                    g.scaleBy(x: k * (1 + 0.025 * sin(t * 2.0)), y: k * (1 - 0.025 * sin(t * 2.0)))
                    g.translateBy(x: -75, y: -75)
                    drawBlob(&g)
                }
            }
            .gesture(DragGesture()
                .onChanged { drag = CGSize(width: $0.translation.width * 0.6, height: $0.translation.height * 0.6) }
                .onEnded { _ in withAnimation(.spring(response: 0.6, dampingFraction: 0.45)) { drag = .zero } })
            .animation(.interactiveSpring, value: drag)
        }
    }

    private func drawBlob(_ g: inout GraphicsContext) {
        let blob = BlobShape.path(in: CGRect(x: 0, y: 0, width: 150, height: 150))
        let big = CGRect(x: -400, y: -400, width: 950, height: 950)
        // Outer shadow: 10px 20px 20px #c9c9c9, only visible outside the (transparent) box
        g.drawLayer { l in
            l.clip(to: Path { $0.addRect(big); $0.addPath(blob) }, style: FillStyle(eoFill: true))
            l.addFilter(.blur(radius: 10))
            l.fill(blob.offsetBy(dx: 10, dy: 20), with: .color(Color(white: 0.788)))
        }
        // Inset shadows, clipped to the blob: second in the list is painted first
        g.drawLayer { l in
            l.clip(to: blob)
            for (dx, dy, blur, c) in [(20.0, 80.0, 15.0, 0.878), (6.0, 33.0, 20.0, 0.788)] {
                l.drawLayer { s in
                    s.addFilter(.blur(radius: blur / 2))
                    s.fill(Path { $0.addRect(big); $0.addPath(blob.offsetBy(dx: dx, dy: dy)) },
                           with: .color(Color(white: c)), style: FillStyle(eoFill: true))
                }
            }
        }
        // ::before highlight (50x15, rotated -30deg) and ::after dot (10x10)
        g.drawLayer { l in
            l.translateBy(x: 20 + 25, y: 20 + 7.5)
            l.rotate(by: .degrees(-30))
            l.fill(Path(roundedRect: CGRect(x: -25, y: -7.5, width: 50, height: 15), cornerRadius: 7.5), with: .color(.white))
        }
        g.fill(Path(ellipseIn: CGRect(x: 20, y: 60, width: 10, height: 10)), with: .color(.white))
    }
}

/// border-radius: 58% 43% 33% 64% / 50% 38% 53% 50% (corners scaled down so neighbours don't overlap).
private enum BlobShape {
    static func path(in r: CGRect) -> Path {
        let hx = [0.58, 0.43, 0.33, 0.64], vy = [0.50, 0.38, 0.53, 0.50]   // TL TR BR BL
        let f = min(1, 1 / (hx[0] + hx[1]), 1 / (hx[2] + hx[3]), 1 / (vy[0] + vy[3]), 1 / (vy[1] + vy[2]))
        let rx = hx.map { $0 * f * r.width }, ry = vy.map { $0 * f * r.height }
        let k = 0.5523
        var p = Path()
        p.move(to: CGPoint(x: r.minX + rx[0], y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX - rx[1], y: r.minY))
        p.addCurve(to: CGPoint(x: r.maxX, y: r.minY + ry[1]),
                   control1: CGPoint(x: r.maxX - rx[1] * (1 - k), y: r.minY), control2: CGPoint(x: r.maxX, y: r.minY + ry[1] * (1 - k)))
        p.addLine(to: CGPoint(x: r.maxX, y: r.maxY - ry[2]))
        p.addCurve(to: CGPoint(x: r.maxX - rx[2], y: r.maxY),
                   control1: CGPoint(x: r.maxX, y: r.maxY - ry[2] * (1 - k)), control2: CGPoint(x: r.maxX - rx[2] * (1 - k), y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX + rx[3], y: r.maxY))
        p.addCurve(to: CGPoint(x: r.minX, y: r.maxY - ry[3]),
                   control1: CGPoint(x: r.minX + rx[3] * (1 - k), y: r.maxY), control2: CGPoint(x: r.minX, y: r.maxY - ry[3] * (1 - k)))
        p.addLine(to: CGPoint(x: r.minX, y: r.minY + ry[0]))
        p.addCurve(to: CGPoint(x: r.minX + rx[0], y: r.minY),
                   control1: CGPoint(x: r.minX, y: r.minY + ry[0] * (1 - k)), control2: CGPoint(x: r.minX + rx[0] * (1 - k), y: r.minY))
        p.closeSubpath()
        return p
    }
}
