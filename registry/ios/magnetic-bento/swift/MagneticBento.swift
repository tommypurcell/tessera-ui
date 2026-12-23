import SwiftUI

/// Magnetic bento: a tinted highlight card glides between light cards as the pointer moves over them.
/// A fake pointer tours the cards on its own; touch and drag takes over.
/// SwiftUI take on @jh3yy's CSS anchor-positioning bento.
struct MagneticBento: View {
    @State private var touch: CGPoint?
    private let cards = BentoCard.all

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width - 32
            let h = geo.size.height - 70 - 36   // use the full height below the Dynamic Island
            let frames = cards.map { $0.frame(in: CGSize(width: w, height: h)) }
            ZStack(alignment: .topLeading) {
                Color(red: 0.98, green: 0.98, blue: 0.98).ignoresSafeArea()
                GridLines().ignoresSafeArea()
                TimelineView(.animation) { ctx in
                    let t = ctx.date.timeIntervalSinceReferenceDate / Reel.slow
                    let tour = touch == nil ? tour(t, frames) : nil
                    let p = touch ?? tour!.point
                    // which tile the highlight is leaving (a), arriving at (b), and how far along (e: 0 -> 1)
                    let (a, b, e): (Int, Int, Double) = tour.map { ($0.from, $0.to, $0.e) }
                        ?? { let i = frames.firstIndex { $0.contains(p) } ?? 0; return (i, i, 1) }()
                    let r = mix(frames[a], frames[b], e)
                    ZStack(alignment: .topLeading) {
                        ForEach(cards.indices, id: \.self) { i in
                            tileBackground.frame(width: frames[i].width, height: frames[i].height)
                                .offset(x: frames[i].minX, y: frames[i].minY)
                        }
                        // ONE highlight: its size and position morph from tile a to tile b, under the text
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(tint(a, b, e).opacity(0.16))
                            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .strokeBorder(tint(a, b, e).opacity(0.3), lineWidth: 1))
                            .frame(width: r.width, height: r.height)
                            .offset(x: r.minX, y: r.minY)
                        ForEach(cards.indices, id: \.self) { i in
                            // each tile's accent (icon colour, link) fades with the highlight, never pops
                            let on = i == b ? e : (i == a ? 1 - e : 0)
                            card(cards[i], on: on)
                                .frame(width: frames[i].width, height: frames[i].height)
                                .offset(x: frames[i].minX, y: frames[i].minY)
                        }
                        if touch == nil {
                            FingerDot().position(p)   // a finger dragging across the cards
                        }
                    }
                }
                .frame(width: w, height: h)
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance: 0)
                    .onChanged { touch = $0.location }
                    .onEnded { _ in touch = nil })
                .padding(.horizontal, 16).padding(.top, 70)
            }
        }
    }

    /// Autoplay tour: the finger glides to the next tile (0.45 s) and rests 0.5 s, drifting a little so the
    /// magnet reads. It parks in each tile's empty band (below the icon, above the text), never on text.
    private func tour(_ t: Double, _ frames: [CGRect]) -> (point: CGPoint, from: Int, to: Int, e: Double) {
        let move = 0.45, rest = 0.5, seg = move + rest
        let n = frames.count, u = t.truncatingRemainder(dividingBy: seg * Double(n))
        let k = Int(u / seg), local = u - Double(k) * seg
        let from = (k + n - 1) % n, to = k
        let f = min(1, local / move), e = f * f * (3 - 2 * f)
        let a = park(frames[from]), b = park(frames[to])
        let drift = 5 * sin(t * 2 * .pi / seg)
        return (CGPoint(x: a.x + (b.x - a.x) * e + drift, y: a.y + (b.y - a.y) * e), from, to, e)
    }

    private func park(_ r: CGRect) -> CGPoint { CGPoint(x: r.midX + r.width * 0.12, y: r.minY + min(r.height * 0.33, 110)) }

    private func mix(_ a: CGRect, _ b: CGRect, _ e: Double) -> CGRect {
        CGRect(x: a.minX + (b.minX - a.minX) * e, y: a.minY + (b.minY - a.minY) * e,
               width: a.width + (b.width - a.width) * e, height: a.height + (b.height - a.height) * e)
    }

    private func tint(_ a: Int, _ b: Int, _ e: Double) -> Color {
        let ca = UIColor(cards[a].tint).cgColor.components ?? [0, 0, 0, 1], cb = UIColor(cards[b].tint).cgColor.components ?? [0, 0, 0, 1]
        return Color(red: ca[0] + (cb[0] - ca[0]) * e, green: ca[1] + (cb[1] - ca[1]) * e, blue: ca[2] + (cb[2] - ca[2]) * e)
    }

    private var tileBackground: some View {
        RoundedRectangle(cornerRadius: 14, style: .continuous).fill(.white)
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(.black.opacity(0.08)))
    }

    /// A tile's contents (its white background is drawn separately, under the highlight). `on` is 0...1.
    private func card(_ c: BentoCard, on: Double) -> some View {
        ZStack(alignment: .topLeading) {
            HStack(alignment: .top) {
                ZStack {
                    Image(systemName: c.icon).foregroundStyle(.gray.opacity(0.7)).opacity(1 - on)
                    Image(systemName: c.icon).foregroundStyle(c.tint).opacity(on)
                }
                .font(.system(size: 24))
                Spacer()
                Text(c.num).font(.system(size: 12, design: .monospaced)).foregroundStyle(.gray)
            }
            .padding(12)
            VStack(alignment: .leading, spacing: 4) {
                Spacer()
                if let code = c.code {
                    VStack(alignment: .leading, spacing: 2) {
                        ForEach(code.split(separator: "\n").map(String.init), id: \.self) {
                            Text($0).lineLimit(1).minimumScaleFactor(0.8)
                        }
                    }
                    .font(.system(size: 12, design: .monospaced)).foregroundStyle(.gray)
                    .padding(.bottom, 10)
                }
                Text(c.title).font(.system(size: c.big ? 28 : 21, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7).foregroundStyle(.black.opacity(0.85))
                Text(c.text).font(.system(size: 13)).foregroundStyle(.black.opacity(0.55))
                    .fixedSize(horizontal: false, vertical: true)
                Text("\(c.link) \(Image(systemName: "arrow.right"))")
                    .font(.system(size: 13, weight: .medium)).foregroundStyle(c.tint)
                    .lineLimit(1).fixedSize()
                    .opacity(on).padding(.top, 2)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
        }
    }
}

private struct GridLines: View {
    var body: some View {
        Canvas { g, s in
            var p = Path()
            for x in stride(from: 0.0, to: s.width, by: 36) { p.move(to: CGPoint(x: x, y: 0)); p.addLine(to: CGPoint(x: x, y: s.height)) }
            for y in stride(from: 0.0, to: s.height, by: 36) { p.move(to: CGPoint(x: 0, y: y)); p.addLine(to: CGPoint(x: s.width, y: y)) }
            g.stroke(p, with: .color(.black.opacity(0.045)), lineWidth: 1)
        }
    }
}

private struct BentoCard {
    let num: String, icon: String, title: String, text: String, link: String
    let tint: Color, col: Int, row: Int, w: Int, h: Int
    var code: String? = nil
    var big: Bool { h == 2 }

    func frame(in size: CGSize) -> CGRect {
        let gap = 10.0
        let cw = (size.width - gap * 2) / 3, ch = (size.height - gap * 2) / 3
        return CGRect(x: Double(col) * (cw + gap), y: Double(row) * (ch + gap),
                      width: Double(w) * cw + Double(w - 1) * gap, height: Double(h) * ch + Double(h - 1) * gap)
    }

    static let all = [
        BentoCard(num: "01", icon: "terminal", title: "Develop.", text: "A local loop fast enough that you stop noticing it. Edit, save, see it.",
                  link: "Start", tint: Color(red: 0.8, green: 0.45, blue: 0.2), col: 0, row: 0, w: 1, h: 2,
                  code: "~/app dev\nready 212ms\nhmr style.css"),
        BentoCard(num: "02", icon: "play.rectangle", title: "Preview.", text: "Every branch gets its own URL.",
                  link: "Previews", tint: Color(red: 0.62, green: 0.3, blue: 0.78), col: 1, row: 0, w: 1, h: 1),
        BentoCard(num: "03", icon: "globe", title: "Ship.", text: "Merge the pull request. That's the deploy, in thirty-one regions.",
                  link: "Docs", tint: Color(red: 0.3, green: 0.5, blue: 0.8), col: 2, row: 0, w: 1, h: 2),
        BentoCard(num: "04", icon: "chart.bar.fill", title: "Observe.", text: "Logs, traces and vitals in one place.",
                  link: "Dashboard", tint: Color(red: 0.8, green: 0.22, blue: 0.5), col: 1, row: 1, w: 1, h: 1),
        BentoCard(num: "05", icon: "arrow.up.left.and.arrow.down.right", title: "Scale.", text: "Traffic spikes stop being events. Capacity follows demand, up and down.",
                  link: "Scaling", tint: Color(red: 0.25, green: 0.7, blue: 0.5), col: 0, row: 2, w: 2, h: 1),
        BentoCard(num: "06", icon: "creditcard", title: "Profit.", text: "Usage-based billing, built in.",
                  link: "Pricing", tint: Color(red: 0.3, green: 0.75, blue: 0.3), col: 2, row: 2, w: 1, h: 1),
    ]
}
