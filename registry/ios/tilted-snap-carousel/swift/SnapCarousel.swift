import SwiftUI

/// Horizontal scroll-snap carousel on a light page: cards snap to the centre, side cards tilt in 3D, shrink and dim.
/// Auto-advances every ~1.5 s. SwiftUI take on @mannupaaji's CSS scroll-snap carousel. iOS 17+ (scrollPosition(id:)).
struct SnapCarousel: View {
    private let cards: [SnapCard] = [
        SnapCard("LLMs for code review", "A checklist that catches real issues instead of noise.", "photo_mountain"),
        SnapCard("Observability, small team", "Logs, traces, and one dashboard that people actually open.", "photo_forest"),
        SnapCard("Leaving micro-frontends", "Shipping speed beat team autonomy once the product stabilized.", "photo_fog"),
        SnapCard("SQLite at the edge", "When a single file database beats Postgres for read-heavy apps.", "photo_lighthouse"),
        SnapCard("Dark mode done right", "Avoiding flash of wrong theme with `color-scheme` and storage.", "photo_bridge"),
        SnapCard("WebSockets vs SSE", "Bidirectional isn't always worth the extra complexity.", "photo_autumn"),
        SnapCard("E2E tests that last", "Playwright flows that cover journeys, not every selector.", "photo_ocean"),
        SnapCard("Monorepos with Turborepo", "Caching builds so CI stops redoing the same work.", "photo_city"),
        SnapCard("API versioning", "Headers, deprecations, and a sunset policy customers understand.", "photo_moss"),
        SnapCard("Stop leaking .env files", "Rotation, Doppler, and pre-commit hooks that actually run.", "photo_strawberry"),
    ]
    @State private var current: Int?

    /// Reel rhythm: two quick flicks then a longer rest, so it never ticks like a metronome.
    private let legs: [Reel.Leg] = [
        .init(to: 3, move: 0.55, hold: 0.35), .init(to: 4, move: 0.55, hold: 0.35), .init(to: 5, move: 0.55, hold: 0.5),
        .init(to: 6, move: 0.55, hold: 0.35), .init(to: 5, move: 0.55, hold: 0.35), .init(to: 4, move: 0.55, hold: 0.5),
        .init(to: 3, move: 0.55, hold: 0.35), .init(to: 2, move: 0.55, hold: 0.35), .init(to: 1, move: 0.55, hold: 0.5),
        .init(to: 2, move: 0.55, hold: 0.35),
    ]

    /// The finger doing each swipe, below the cards: touches down, drags with the card for half the move, lifts.
    private var finger: some View {
        GeometryReader { geo in
            TimelineView(.animation) { ctx in
                let (_, i, u) = Reel.schedule(ctx.date, legs)
                let leg = legs[i], from = legs[(i + legs.count - 1) % legs.count].to
                let dir = leg.to > from ? 1.0 : -1.0   // 1 = cards move left
                let f = min(1, max(0, (u - leg.hold) / (leg.move / 2)))
                let down = u > leg.hold - 0.08 && u < leg.hold + leg.move / 2
                let fade = min(1, (u - leg.hold + 0.08) / 0.08) * min(1, (leg.hold + leg.move / 2 - u) / 0.1)
                FingerDot()
                    .position(x: geo.size.width / 2 + dir * (110 - 260 * Reel.flick(f * 0.5)), y: geo.size.height / 2 + 310)
                    .opacity(down ? fade : 0)
            }
        }
        .ignoresSafeArea()
    }

    var body: some View {
        ZStack {
            Color(white: 0.97).ignoresSafeArea()
            VStack {   // centred vertically
                ScrollView(.horizontal, showsIndicators: false) {
                    TimelineView(.animation(paused: !Reel.on)) { ctx in
                    // Reel mode: two quick flicks, then a longer rest; 2 -> 6 and back. Driven every frame.
                    let s = Reel.schedule(ctx.date, legs).value
                    HStack(spacing: -30) {   // tight so ~60 pt of each tilted neighbour shows
                        ForEach(cards.indices, id: \.self) { i in
                            SnapCardView(card: cards[i])
                                .frame(width: 290, height: 520)   // centre card ~60% of the screen height
                                .id(i)
                                .zIndex(-abs(Double(i) - (Reel.on ? s : Double(current ?? 0))))   // centred card always draws on top
                                .visualEffect { view, proxy in
                                    // -1 / 1 at the screen edges; clamp so neighbours stay tilted photos (max 35 deg)
                                    let f = proxy.frame(in: .scrollView(axis: .horizontal))
                                    let w = proxy.bounds(of: .scrollView(axis: .horizontal))?.width ?? 402
                                    let v = max(-1, min(1, (f.midX - w / 2) / (w / 2 + f.width / 2) * 2))
                                    let far = abs(f.midX - w / 2) / 260   // cards from the centre; 2+ are hidden
                                    return view
                                        .opacity(max(0, min(1, (1.5 - far) / 0.4)))   // only 3 cards ever show, no pile-up of titles
                                        .rotation3DEffect(.degrees(-35 * v), axis: (0, 1, 0), perspective: 0.4)
                                        .scaleEffect(1 - 0.1 * abs(v))
                                        .brightness(-0.15 * abs(v))
                                }
                        }
                    }
                    .offset(x: Reel.on ? -260 * s : 0)
                    }
                    .scrollTargetLayout()
                }
                .contentMargins(.horizontal, 56, for: .scrollContent)  // (402 - 290) / 2
                .scrollTargetBehavior(.viewAligned)
                .scrollPosition(id: $current)
                .frame(height: 560)
            }
        }
        .overlay { if Reel.on { finger } }
        .task {
            guard !Reel.on else { return }
            // start on card 2 so there is a neighbour on each side, then step 2 -> 7 and back (no jump back to card 1)
            try? await Task.sleep(for: .milliseconds(50)); current = 1
            let path = Array(2...6) + Array((1...5).reversed())
            while !Task.isCancelled {
                for i in path {
                    try? await Task.sleep(for: .seconds(1.5) * Reel.slow)
                    withAnimation(.easeInOut(duration: 0.7).reel) { current = i }
                }
            }
        }
    }
}

private struct SnapCard {
    let title: String, subtitle: String, photo: String
    init(_ t: String, _ s: String, _ p: String) { title = t; subtitle = s; photo = p }
}

private struct SnapCardView: View {
    let card: SnapCard

    var body: some View {
        RoundedRectangle(cornerRadius: 22, style: .continuous)
            .fill(Color.gray)
            .overlay {
                Image(card.photo).resizable().scaledToFill()
            }
            .overlay {
                LinearGradient(colors: [.clear, .black.opacity(0.75)], startPoint: .center, endPoint: .bottom)
            }
            .overlay(alignment: .bottomLeading) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(card.title).font(.system(size: 22, weight: .semibold)).lineLimit(2)
                    Text(card.subtitle).font(.system(size: 13)).lineLimit(2).opacity(0.85)
                }
                .foregroundStyle(.white).padding(16)
            }
            .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            .shadow(color: .black.opacity(0.25), radius: 14, y: 10)
    }
}

#Preview { SnapCarousel() }
