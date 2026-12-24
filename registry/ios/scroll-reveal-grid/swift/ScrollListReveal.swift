import SwiftUI

/// Light staggered two-column photo grid under a big "Scroll" title; every tile scales and
/// fades in as it enters from the bottom. SwiftUI take on @jh3yy's CSS `animation-range: entry` reveal.
struct ScrollListReveal: View {
    private typealias Tile = (height: CGFloat, image: String, colors: [Color])
    private let left: [Tile] = [
        (150, "photo_moss", []), (230, "photo_strawberry", []),
        (120, "photo_lighthouse", []), (300, "photo_mountain", []), (170, "photo_autumn", []),
        (240, "photo_bridge", []), (130, "photo_ocean", []), (200, "photo_forest", []),
    ]   // both columns end at about the same height (~1620 pt)
    private let right: [Tile] = [
        (230, "photo_fog", []), (130, "photo_keyboard", []),
        (280, "photo_desert", []), (150, "photo_city", []), (250, "photo_forest", []),
        (140, "photo_moss", []), (320, "photo_strawberry", []),
    ]

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            Color(red: 0.97, green: 0.98, blue: 0.97)
            Text("Scroll").font(.system(size: 80, weight: .heavy)).foregroundStyle(.black.opacity(0.08))   // sits behind the photos, as in the post
                .rotationEffect(.degrees(-8)).padding(.leading, 8).padding(.bottom, 60)
            ScrollView {
                TimelineView(.animation(paused: !Reel.on)) { ctx in
                    HStack(alignment: .top, spacing: 12) {
                        column(left)
                        column(right).padding(.top, 50)
                    }
                    .padding(.horizontal, 14).padding(.top, 12).padding(.bottom, 70)
                    // Reel mode: glide down ~780 pt (to the last photos) and back, driven every frame so it is perfectly smooth
                    .offset(y: Reel.on ? -780 * Reel.pingPong(ctx.date, period: 12) : 0)
                }
            }
            .padding(.top, 60)
        }
        .overlay(alignment: .top) {   // keep photos out from under the clock / Dynamic Island
            Color(red: 0.97, green: 0.98, blue: 0.97).frame(height: 60)
        }
        .ignoresSafeArea()
    }

    private func column(_ tiles: [Tile]) -> some View {
        VStack(spacing: 12) {
            ForEach(tiles.indices, id: \.self) { i in
                RoundedRectangle(cornerRadius: 12)
                    .fill(Color.gray.opacity(0.2))
                    .overlay { Image(tiles[i].image).resizable().scaledToFill().clipped() }
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                    .frame(height: tiles[i].height)
                    .visualEffect { v, proxy in
                        // Scroll-driven entry, like CSS animation-range: entry. 0 just below the bottom edge,
                        // 1 once 60% of the tile is on screen. Tiles leaving at the top stay as they are.
                        let f = proxy.frame(in: .scrollView(axis: .vertical))
                        let h = proxy.bounds(of: .scrollView(axis: .vertical))?.height ?? 800
                        let k = max(0, min(1, (h - f.minY) / (f.height * 0.6)))
                        return v.opacity(k).scaleEffect(0.8 + 0.2 * k).offset(y: 50 * (1 - k))
                    }
            }
        }
    }
}

#Preview { ScrollListReveal() }
