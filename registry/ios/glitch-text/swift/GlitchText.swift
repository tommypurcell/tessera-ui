import SwiftUI

/// Glitch text: red/cyan channel split plus a sliced band that jumps sideways, in short bursts.
/// SwiftUI take on @NanouuSymeon's CSS glitch effect.
struct GlitchText: View {
    let text: String
    var font: Font = .system(size: 64, weight: .black, design: .monospaced)
    var every: Double = 2.5   // seconds between bursts
    var burst: Double = 0.6   // how long a burst lasts

    var body: some View {
        TimelineView(.animation) { ctx in
            let g = Glitch(t: ctx.date.timeIntervalSinceReferenceDate, every: every, burst: burst)
            ZStack {
                label.foregroundStyle(.red).offset(x: g.split, y: g.dy).blendMode(.screen)
                label.foregroundStyle(.cyan).offset(x: -g.split, y: -g.dy).blendMode(.screen)
                label.foregroundStyle(.white)
                    .mask(BandMask(top: g.bandTop, height: g.bandHeight, inverted: true))
                label.foregroundStyle(.white)
                    .offset(x: g.slice)
                    .mask(BandMask(top: g.bandTop, height: g.bandHeight, inverted: false))
            }
            .compositingGroup()
        }
    }

    private var label: some View { Text(text).font(font) }
}

private struct Glitch {
    var split = 1.5, dy = 0.0, slice = 0.0, bandTop = 0.0, bandHeight = 0.0

    init(t: Double, every: Double, burst: Double) {
        guard t.truncatingRemainder(dividingBy: every) < burst else { return }
        let step = (t * 20).rounded(.down)  // new random values 20x a second
        split = 2 + 6 * r(step)
        dy = 3 * (r(step + 1) - 0.5)
        slice = 24 * (r(step + 2) - 0.5)
        bandTop = r(step + 3) * 0.8
        bandHeight = 0.08 + 0.22 * r(step + 4)
    }

    private func r(_ n: Double) -> Double {  // cheap repeatable random, 0..<1
        let x = sin(n * 12.9898) * 43758.5453
        return x - x.rounded(.down)
    }
}

private struct BandMask: View {
    let top: Double, height: Double, inverted: Bool

    var body: some View {
        GeometryReader { geo in
            let band = Rectangle()
                .frame(height: geo.size.height * height)
                .offset(y: geo.size.height * top)
            if inverted {
                Rectangle().overlay(alignment: .top) { band.blendMode(.destinationOut) }.compositingGroup()
            } else {
                band
            }
        }
    }
}

#Preview {
    GlitchText(text: "GLITCH")
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(.black)
}
