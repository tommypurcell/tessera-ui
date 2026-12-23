import SwiftUI

/// Glitch hover button: on hover a grey box fades in and every letter flips through "_" and random
/// symbols, staggered left to right. A finger taps it and the text cycles; press-and-hold also works.
/// SwiftUI take on @jh3yy's CSS pseudo-element content flip.
struct GlitchButton: View {
    private let words = ["Tap Me", "Follow for more"]   // "tap", never "click": this is an iPhone
    private let symbols = Array("x$≈çπ&#@%¥§∆Ω?!≡≻")
    private let period = 7.5, flip = 0.5
    @State private var pressedAt = -100.0
    @State private var down = false

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            GridBackdrop().ignoresSafeArea()
            TimelineView(.animation) { ctx in
                let t = ctx.date.timeIntervalSinceReferenceDate / Reel.slow
                let cyc = t / period, phase = (cyc - cyc.rounded(.down)) * period
                let autoOn = phase > 0.75 && phase < 3.4 || phase > 4.6 && phase < 6.6   // button lights up as the finger presses
                let hover = down || autoOn
                let start = down ? pressedAt : (cyc.rounded(.down) * period + (phase > 4.6 ? 4.6 : 1.1))
                let word = Array(words[Int(cyc) % words.count].uppercased())
                // "Explode": tilt the button in 3D and pull the flipping layer off the base text, like the post's toggle
                let x = ease((phase - 3.8) / 0.7) - ease((phase - 6.8) / 0.6)
                ZStack {
                    ZStack {
                        RoundedRectangle(cornerRadius: 4).fill(.white.opacity(hover ? 0.14 : 0))
                            .animation(.easeOut(duration: 0.25).reel, value: hover)
                        label(word.map { String($0) }).foregroundStyle(.white.opacity(1 - 0.55 * x))
                            .opacity(x > 0.01 ? 1 : 0)
                        label(word.indices.map { String(char(word, $0, elapsed: t - start - Double($0) * 0.05)) })
                            .foregroundStyle(.white)
                            .offset(x: 26 * x, y: -34 * x)
                    }
                    .fixedSize()
                    // the finger taps the button's bottom padding, below the letters, never on them
                    .overlay(alignment: .bottom) { if !down { pointer(phase) } }
                    .rotation3DEffect(.degrees(48 * x), axis: (1, 0, 0), perspective: 0.6)
                    .rotationEffect(.degrees(-16 * x))
                }
            }
            .gesture(DragGesture(minimumDistance: 0)
                .onChanged { _ in if !down { down = true; pressedAt = Date.timeIntervalSinceReferenceDate / Reel.slow } }
                .onEnded { _ in down = false })
        }
    }

    private func label(_ chars: [String]) -> some View {
        HStack(spacing: 0) {
            ForEach(chars.indices, id: \.self) { Text(chars[$0]).frame(width: 24) }
        }
        .font(.system(size: 40, weight: .medium, design: .monospaced))
        .padding(.horizontal, 14).padding(.vertical, 44)   // tall enough that a 40 pt finger fits under the text
    }

    private func ease(_ x: Double) -> Double { let f = min(max(x, 0), 1); return f * f * (3 - 2 * f) }

    private func pointer(_ phase: Double) -> some View {
        // a finger arrives from below, taps for 0.2 s, then lifts fully away before the glitch starts at 1.1
        let arrive = ease((phase - 0.35) / 0.4), leave = ease((phase - 0.95) / 0.13)
        return FingerDot(pressed: phase > 0.75 && phase < 0.95)
            .offset(y: 6 + 40 * (1 - arrive) + 40 * leave)   // centre 14 pt above the bottom edge, top 10 pt below the text
            .opacity(arrive - leave)
    }

    /// Mirrors the CSS keyframes: 20% "_", 40% / 60% / 80% random symbols, then the real letter.
    private func char(_ w: [Character], _ i: Int, elapsed: Double) -> Character {
        let p = elapsed / flip
        guard p >= 0.2, p < 1, w[i] != " " else { return w[i] }
        if p < 0.4 { return "_" }
        let n = p < 0.6 ? 1 : (p < 0.8 ? 2 : 3)
        return symbols[(i * 7 + n * 5 + w.count) % symbols.count]
    }
}

private struct GridBackdrop: View {
    var body: some View {
        Canvas { g, s in
            var p = Path()
            for x in stride(from: 0.0, to: s.width, by: 32) { p.move(to: CGPoint(x: x, y: 0)); p.addLine(to: CGPoint(x: x, y: s.height)) }
            for y in stride(from: 0.0, to: s.height, by: 32) { p.move(to: CGPoint(x: 0, y: y)); p.addLine(to: CGPoint(x: s.width, y: y)) }
            g.stroke(p, with: .color(.white.opacity(0.06)), lineWidth: 1)
        }
    }
}
