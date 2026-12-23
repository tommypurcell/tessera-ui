import SwiftUI

/// A glowing black-hole disk that toggles a "Dither" checkbox: the picture turns into grey Bayer dots on white
/// (Metal shader in Dither.metal), then back. A fake pointer clicks the checkbox. SwiftUI take on @flornkm's dither plugin.
struct DitherEffect: View {
    private let loop = 9.0

    var body: some View {
        TimelineView(.animation) { ctx in
            let t = ctx.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: loop)
            // checkbox is clicked at 1.5s (on) and 6.0s (off)
            let on = t > 1.5 && t < 6.0
            let amt = on ? ease((t - 1.5) / 0.4) : (t >= 6.0 ? 1 - ease((t - 6.0) / 0.4) : 0)
            ZStack {
                Canvas { g, size in drawHole(g, size, ctx.date.timeIntervalSinceReferenceDate) }
                    .colorEffect(ShaderLibrary.ditherEffect(.float(3), .float(amt)))
                VStack {
                    Spacer()
                    HStack(spacing: 8) {
                        RoundedRectangle(cornerRadius: 4).fill(on ? Color.black : .white).frame(width: 18, height: 18)
                            .overlay { if on { Image(systemName: "checkmark").font(.system(size: 11, weight: .bold)).foregroundStyle(.white) } }
                        Text("Dither").font(.system(size: 16)).foregroundStyle(on ? .black : .white)
                    }
                    .padding(.bottom, 110)
                }
                Pointer(t: t).allowsHitTesting(false)
            }
        }
        .background(Color.black)
        .ignoresSafeArea()
    }

    private func ease(_ x: Double) -> Double { let c = min(max(x, 0), 1); return c * c * (3 - 2 * c) }

    private func drawHole(_ g: GraphicsContext, _ size: CGSize, _ t: Double) {
        g.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Color(red: 0.05, green: 0.02, blue: 0.1)))
        for i in 0..<70 {   // stars
            let s = Double(i)
            let x = (sin(s * 9.1) * 0.5 + 0.5) * size.width, y = (sin(s * 5.3) * 0.5 + 0.5) * size.height
            g.fill(Path(CGRect(x: x, y: y, width: 1.5, height: 1.5)), with: .color(.white.opacity(0.4)))
        }
        let c = CGPoint(x: size.width / 2, y: size.height * 0.42)
        var tilt = g
        tilt.translateBy(x: c.x, y: c.y)
        tilt.rotate(by: .degrees(14))
        let colors: [Color] = [Color(red: 0.35, green: 0.1, blue: 0.4), Color(red: 0.8, green: 0.2, blue: 0.2),
                               Color(red: 1, green: 0.55, blue: 0.1), Color(red: 1, green: 0.85, blue: 0.5), .white]
        // accretion disk: concentric flattened ellipses, brightest near the hole
        for i in 0..<40 {
            let f = Double(i) / 39
            let r = 190 - 120 * f
            let swirl = sin(t * 0.9 + f * 9) * 8
            let rect = CGRect(x: -r + swirl, y: -r * 0.38, width: r * 2, height: r * 0.76)
            let ci = min(Int(f * Double(colors.count)), colors.count - 1)
            var layer = tilt
            layer.addFilter(.blur(radius: 10))
            layer.fill(Path(ellipseIn: rect), with: .color(colors[ci].opacity(0.22)))
        }
        tilt.fill(Path(ellipseIn: CGRect(x: -70, y: -48, width: 140, height: 96)),
                  with: .color(Color(red: 0.05, green: 0.02, blue: 0.1)))
        tilt.stroke(Path(ellipseIn: CGRect(x: -72, y: -50, width: 144, height: 100)),
                    with: .color(.white.opacity(0.9)), lineWidth: 3)
    }
}

private struct Pointer: View {
    let t: Double
    var body: some View {
        GeometryReader { geo in
            let target = CGPoint(x: geo.size.width / 2 - 24, y: geo.size.height - 110 - 9)
            let home = CGPoint(x: geo.size.width * 0.8, y: geo.size.height * 0.75)
            let a = t < 1.5 ? min(max(t / 1.2, 0), 1) : (t < 6.0 ? 1 : (t < 7.5 ? 1 : max(1 - (t - 7.5) / 1.0, 0)))
            Image(systemName: "cursorarrow").font(.system(size: 22)).foregroundStyle(.gray)
                .shadow(radius: 2)
                .position(x: home.x + (target.x - home.x) * a, y: home.y + (target.y - home.y) * a)
        }
    }
}

#Preview { DitherEffect() }
