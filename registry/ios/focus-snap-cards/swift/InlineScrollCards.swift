import SwiftUI

/// Dark horizontal snapping cards: the centred card grows, gains colour and shows its word;
/// the others are small, grey and dim. SwiftUI take on @jh3yy's CSS inline-axis scroll-driven animation.
struct InlineScrollCards: View {
    private let items: [(word: String, image: String)] = [
        ("CREATE", "photo_strawberry"), ("BREATHE", "photo_ocean"), ("COLLECT", "photo_fog"),
        ("MAKE", "photo_lighthouse"), ("HELP", "photo_city"), ("BECOME", "photo_bridge"),
        ("LOVE", "photo_mountain"), ("EXPLORE", "photo_forest"),
    ]

    @State private var current: String?

    var body: some View {
        GeometryReader { geo in
            ScrollView(.horizontal, showsIndicators: false) {
                TimelineView(.animation(paused: !Reel.on)) { ctx in
                    HStack(spacing: 8) {   // cards never overlap, so there is no z-order to flip
                        ForEach(items, id: \.word) { Card(word: $0.word, image: $0.image).id($0.word) }
                    }
                    // Reel mode: flick to the next card, rest, repeat; right to BECOME and back. Driven every frame.
                    .offset(x: Reel.on ? -268 * Reel.steps(ctx.date, stops: stops, move: move, hold: hold, ease: Reel.flick) : 0)
                }
                .scrollTargetLayout()
            }
            .scrollTargetBehavior(.viewAligned)
            .scrollPosition(id: $current)
            .task {
                guard !Reel.on else { return }
                try? await Task.sleep(for: .milliseconds(50)); current = "BREATHE"   // start on card 2 so both neighbours show
            }
            .contentMargins(.horizontal, (geo.size.width - 260) / 2, for: .scrollContent)
            .frame(maxHeight: .infinity)
        }
        .overlay { if Reel.on { finger } }
        .background(Color(white: 0.07))
        .ignoresSafeArea()
    }

    private let stops: [Double] = [2, 3, 4, 5, 4, 3, 2, 1], move = 0.6, hold = 0.6

    /// The finger that does each flick: touches down in the lower third, drags sideways with the card
    /// for the first half of the move, then lifts while the card keeps coasting.
    private var finger: some View {
        GeometryReader { geo in
            TimelineView(.animation) { ctx in
                let (i, u) = Reel.stepPhase(ctx.date, count: stops.count, move: move, hold: hold)
                let dir = stops[i] > stops[(i + stops.count - 1) % stops.count] ? 1.0 : -1.0   // 1 = cards move left
                let f = min(1, max(0, (u - hold) / (move / 2)))       // 0 -> 1 over the first half of the move
                let down = u > hold - 0.08 && u < hold + move / 2
                let fade = min(1, (u - hold + 0.08) / 0.08) * min(1, (hold + move / 2 - u) / 0.1)
                FingerDot()
                    .position(x: geo.size.width / 2 + dir * (110 - 268 * Reel.flick(f * 0.5)), y: geo.size.height * 0.8)
                    .opacity(down ? fade : 0)
            }
        }
    }
}

/// Where a card sits across the screen: 0 in the centre, -1 / 1 at the edges (like scrollTransition's phase).
private func phase(_ proxy: GeometryProxy) -> Double {
    let f = proxy.frame(in: .scrollView(axis: .horizontal))
    let w = proxy.bounds(of: .scrollView(axis: .horizontal))?.width ?? 402
    return (f.midX - w / 2) / (w / 2 + f.width / 2)
}

private struct Card: View {
    let word: String, image: String

    var body: some View {
        RoundedRectangle(cornerRadius: 12)
            .fill(Color.black)
            .overlay { Image(image).resizable().scaledToFill().clipped() }
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay {
                Text(word).font(.system(size: 28, weight: .regular)).tracking(6).foregroundStyle(.white)
                    .visualEffect { v, proxy in v.opacity(1 - min(1, abs(phase(proxy)) * 3)) }
            }
            .frame(width: 260, height: 500)
            .shadow(color: .black.opacity(0.5), radius: 14, y: 8)
            .visualEffect { v, proxy in
                let d = min(1, abs(phase(proxy)) * 1.8)
                let w = proxy.bounds(of: .scrollView(axis: .horizontal))?.width ?? 402
                let far = abs(proxy.frame(in: .scrollView(axis: .horizontal)).midX - w / 2) / 268   // cards from the centre
                return v.scaleEffect(1 - 0.15 * d).grayscale(d).brightness(-0.1 * d)
                    .opacity(max(0, min(1, (1.7 - far) / 0.7)))   // the next card fades in gently at the edge
            }
    }
}

#Preview { InlineScrollCards() }
