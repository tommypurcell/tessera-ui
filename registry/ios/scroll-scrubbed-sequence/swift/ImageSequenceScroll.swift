import SwiftUI

/// A product "frame sequence" scrubbed by scroll: a white earbud case opens, the buds float out, the lid lifts off.
/// Frames are drawn per scroll progress. SwiftUI take on @austin_malerba's Framer Motion ImageSequence.
struct ImageSequenceScroll: View {
    @State private var offset: CGFloat = 0
    private let scrollLength: CGFloat = 3000

    var body: some View {
        GeometryReader { screen in
            let p = min(max(offset / (scrollLength - screen.size.height), 0), 1)
            ZStack {
                Color.black.ignoresSafeArea()
                Canvas { g, size in drawCase(g, size, p) }
                ScrollView {
                    Color.clear.frame(height: scrollLength)
                        .background(GeometryReader { geo in
                            Color.clear.preference(key: OffsetKey.self, value: -geo.frame(in: .named("seq")).minY)
                        })
                }
                .coordinateSpace(name: "seq")
                .onPreferenceChange(OffsetKey.self) { offset = $0 }
                .scrollIndicators(.hidden)
            }
        }
    }

    private let shell = LinearGradient(colors: [.white, Color(white: 0.78)], startPoint: .top, endPoint: .bottom)

    private func ease(_ x: Double) -> Double { let c = min(max(x, 0), 1); return c * c * (3 - 2 * c) }

    private func drawCase(_ g: GraphicsContext, _ size: CGSize, _ p: Double) {
        let cx = size.width / 2, cy = size.height * 0.52
        let w = 220.0, h = 190.0
        let open = ease(p / 0.25)               // lid hinges open
        let out = ease((p - 0.25) / 0.3)        // buds rise out then drop away
        let lift = ease((p - 0.6) / 0.3)        // lid detaches and floats up
        let bud = ease((p - 0.5) / 0.3)
        let body = CGRect(x: cx - w / 2, y: cy, width: w, height: h)
        // lid: closed = flat on top of body; open = taller, shows interior; lifted = far above
        let lidH = 40 + 50 * open
        let lidY = cy - lidH + 8 - lift * 260 - (open * 10)
        let lid = CGRect(x: cx - w / 2 + 4 * open, y: lidY, width: w - 8 * open, height: lidH)
        // buds
        let budDy = -70 * out + 220 * bud - 0
        if open > 0.3 {
            for s in [-1.0, 1.0] {
                let r = CGRect(x: cx + s * 48 - 24, y: cy - 40 + budDy, width: 48, height: 70)
                g.fill(Path(ellipseIn: r), with: .color(.white))
                g.fill(Path(roundedRect: CGRect(x: cx + s * 48 + (s > 0 ? 10 : -22), y: r.maxY - 20, width: 12, height: 50 * bud + 8), cornerRadius: 5),
                       with: .color(Color(white: 0.9)))
            }
        }
        g.fill(Path(roundedRect: body, cornerRadius: 52), with: .linearGradient(Gradient(colors: [.white, Color(white: 0.75)]), startPoint: CGPoint(x: cx, y: cy), endPoint: CGPoint(x: cx, y: cy + h)))
        g.fill(Path(ellipseIn: CGRect(x: cx - 3, y: cy + h * 0.45, width: 6, height: 6)), with: .color(Color(red: 0.3, green: 0.9, blue: 0.4)))
        // lid
        g.fill(Path(roundedRect: lid, cornerRadius: 40), with: .linearGradient(Gradient(colors: [.white, Color(white: 0.82)]), startPoint: CGPoint(x: cx, y: lid.minY), endPoint: CGPoint(x: cx, y: lid.maxY)))
        if open > 0.3 {
            for s in [-1.0, 1.0] {
                g.fill(Path(ellipseIn: CGRect(x: cx + s * 48 - 34, y: lid.minY + 12, width: 68, height: lidH * 0.6)),
                       with: .color(Color(white: 0.6).opacity(open)))
            }
        }
    }
}

private struct OffsetKey: PreferenceKey {
    static let defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}

#Preview { ImageSequenceScroll() }
