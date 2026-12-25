import SwiftUI

/// Out-of-frame scroll cards: each athlete stands inside their card, clipped by it; as the card reaches the
/// middle of the screen the athlete grows and their head and shoulders break out over the card's top edge.
/// SwiftUI take on @jh3yy's CSS scroll pop-out. iOS 17+.
struct PopOutScroll: View {
    fileprivate struct Item { let image, venue, word, label, stat: String }
    private let items: [Item] = [
        Item(image: "pop_run", venue: "venue_run", word: "RUN", label: "RUNNING", stat: "5.2 km · 24 min"),
        Item(image: "pop_basketball", venue: "venue_basketball", word: "HOOPS", label: "BASKETBALL", stat: "18 pts · 7 reb"),
        Item(image: "pop_tennis", venue: "venue_tennis", word: "TENNIS", label: "TENNIS", stat: "3 sets · 2 h 04"),
        Item(image: "pop_boxing", venue: "venue_boxing", word: "BOX", label: "BOXING", stat: "8 rounds · 412 kcal"),
        Item(image: "pop_volley", venue: "venue_volley", word: "SPIKE", label: "VOLLEYBALL", stat: "3 sets · 21 kills"),
        Item(image: "pop_dance", venue: "venue_dance", word: "DANCE", label: "DANCE", stat: "45 min · 380 kcal"),
    ]
    private let card = 230.0, spacing = 76.0
    private let period = 12.0   // reel: down the list and back

    var body: some View {
        GeometryReader { geo in
            ScrollView {
                TimelineView(.animation(paused: !Reel.on)) { ctx in
                    // Reel mode: three copies of the list scroll up endlessly; one full set per loop, so it never runs out
                    // and the last frame equals the first. Normal mode: the list once.
                    let sets = Reel.on ? 3 : 1, setHeight = (card + spacing) * Double(items.count)
                    let u = (ctx.date.timeIntervalSinceReferenceDate / Reel.slow).truncatingRemainder(dividingBy: period) / period
                    VStack(spacing: spacing) {
                        ForEach(0..<(items.count * sets), id: \.self) { PopCard(item: items[$0 % items.count]) }
                    }
                    .padding(.vertical, Reel.on ? 0 : (geo.size.height - card) / 2)
                    .frame(maxWidth: .infinity)
                    .offset(y: Reel.on ? -setHeight * (1 + u) : 0)
                }
            }
            .scrollDisabled(Reel.on)
            // the list fades out under the status bar, so nothing slides under the Dynamic Island
            .mask {
                VStack(spacing: 0) {
                    Color.clear.frame(height: 54)   // nothing under the clock / Dynamic Island
                    LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom).frame(height: 60)
                    Color.black
                }
            }
            .overlay(alignment: .trailing) { if Reel.on { finger(geo.size) } }
        }
        .ignoresSafeArea()
        .background(Color.hex(0x0B0B0F))
    }

    /// A finger in the right-hand margin (never over a person) making repeated swipes in the scroll direction.
    private func finger(_ size: CGSize) -> some View {
        TimelineView(.animation) { ctx in
            let t = (ctx.date.timeIntervalSinceReferenceDate / Reel.slow).truncatingRemainder(dividingBy: period)
            let up = true                                            // the list always moves up
            let local = t.truncatingRemainder(dividingBy: 1.5)       // 12 s loop = 8 swipes
            let k = min(1, max(0, (local - 0.1) / 1.1)), ease = k * k * (3 - 2 * k)
            let (y0, y1) = up ? (0.72, 0.34) : (0.34, 0.72)
            let show = min(1, local / 0.12) * min(1, max(0, (1.32 - local) / 0.12))
            FingerDot()
                .position(x: size.width - 16, y: size.height * (y0 + (y1 - y0) * ease))
                .opacity(show)
        }
    }
}

private struct PopCard: View {
    let item: PopOutScroll.Item
    private let shape = RoundedRectangle(cornerRadius: 32, style: .continuous)

    var body: some View {
        // 1. card: a window onto the empty venue. The photo drifts against the scroll so it reads as depth.
        // Fixed size; every other layer is an overlay.
        Color.black
            .overlay {
                Image(item.venue).resizable().scaledToFill()
                    .frame(width: 338, height: 290)
                    .visualEffect { v, proxy in v.offset(y: -24 * phase(proxy, cardBottomOffset: -30)) }
            }
            .overlay(LinearGradient(colors: [.clear, .black.opacity(0.55)], startPoint: .center, endPoint: .bottom))   // label legibility
            // 2. huge word behind the person, clipped to the card, drifting with the scroll for depth
            .overlay {
                Text(item.word)
                    .font(.system(size: 110, weight: .black, design: .rounded).italic())
                    .foregroundStyle(.white.opacity(0.14))
                    .fixedSize()
                    .rotationEffect(.degrees(-6))
                    .visualEffect { v, proxy in v.offset(x: 20 * phase(proxy, cardBottomOffset: 115 - proxy.size.height / 2)) }
            }
            .clipShape(shape)
            .frame(width: 338, height: 230)
            // 4. contact shadow
            .overlay(alignment: .bottom) {
                Ellipse().fill(.black.opacity(0.25)).frame(width: 120, height: 16).blur(radius: 8).padding(.bottom, 2)
            }
            // 3. the person: clipped by the card extended 200 pt upward, so bottom and sides clip, the top is free
            .overlay(alignment: .bottom) {
                // 265 pt tall with the feet 55 pt below the card's bottom edge (cut off by the card);
                // at rest the head is 30 pt inside the top edge
                Image(item.image)
                    .resizable().scaledToFit()
                    .frame(height: 265)
                    .visualEffect { v, proxy in
                        // |phase| 0.55 -> 0.1: grows from 1 to 1.32 off the bottom anchor (smoothstep),
                        // so head and shoulders break out ~55 pt over the top edge at the centre of the screen
                        let x = min(1, max(0, (0.55 - abs(phase(proxy, cardBottomOffset: -55))) / 0.45))
                        return v.scaleEffect(1 + 0.32 * x * x * (3 - 2 * x), anchor: .bottom)
                    }
                    .offset(y: 55)
                    .frame(width: 338, height: 430, alignment: .bottom)
                    .clipShape(UnevenRoundedRectangle(bottomLeadingRadius: 32, bottomTrailingRadius: 32, style: .continuous))
            }
            // 5. label in front of the person
            .overlay(alignment: .bottomLeading) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.label).font(.system(size: 13, weight: .semibold)).tracking(1.5).foregroundStyle(.white.opacity(0.85))
                    Text(item.stat).font(.system(size: 12)).foregroundStyle(.white.opacity(0.6))
                }
                .shadow(color: .black.opacity(0.35), radius: 4, y: 1)   // stays readable over the athlete's legs
                .padding(16)
            }
    }
}

/// Where a card sits in the scroll view: 0 in the middle, -1 / 1 at the top / bottom edge.
/// `cardBottomOffset`: how far the card's bottom edge is below this view's bottom edge.
private func phase(_ proxy: GeometryProxy, cardBottomOffset: Double) -> Double {
    let f = proxy.frame(in: .scrollView(axis: .vertical))
    let h = proxy.bounds(of: .scrollView(axis: .vertical))?.height ?? 874
    let cardMid = f.maxY + cardBottomOffset - 115
    return max(-1, min(1, (cardMid - h / 2) / (h / 2 + 115)))
}

private extension Color {
    static func hex(_ v: UInt32) -> Color {
        Color(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
    }
}

#Preview { PopOutScroll() }
