import SwiftUI

/// Dark horizontal strip of small portrait cards; each photo slides sideways inside its card as it
/// crosses the screen. SwiftUI take on @jh3yy's CSS parallax.
struct ParallaxCards: View {
    private let items = ["photo_moss", "photo_strawberry", "photo_lighthouse", "photo_mountain",
                           "photo_autumn", "photo_bridge", "photo_ocean", "photo_fog",
                           "photo_keyboard", "photo_desert", "photo_city", "photo_forest"]

    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            TimelineView(.animation(paused: !Reel.on)) { ctx in
                HStack(spacing: 14) {
                    ForEach(items, id: \.self) { Card(image: $0) }
                }
                .padding(.horizontal, 44)   // first card starts centred: (402 - 315) / 2
                // Reel mode: glide 7 cards right and back at a steady speed, easing only at the turns.
                // Exactly periodic, so the loop's last frame equals its first.
                .offset(x: Reel.on ? -7 * 329 * Reel.glide(ctx.date, period: 14) : 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(GridBackground())
        .ignoresSafeArea()
    }
}

private struct GridBackground: View {
    var body: some View {
        Canvas { ctx, size in
            ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Color(white: 0.06)))
            var p = Path()
            for x in stride(from: 0, to: size.width, by: 28) { p.move(to: .init(x: x, y: 0)); p.addLine(to: .init(x: x, y: size.height)) }
            for y in stride(from: 0, to: size.height, by: 28) { p.move(to: .init(x: 0, y: y)); p.addLine(to: .init(x: size.width, y: y)) }
            ctx.stroke(p, with: .color(.white.opacity(0.05)), lineWidth: 1)
        }
    }
}

private struct Card: View {
    let image: String

    var body: some View {
        // Photo is wider than the card; the card clips it, and it slides as the card moves.
        Color.clear
            .frame(width: 315, height: 600)   // ~70% of the screen height
            .overlay {
                Image(image).resizable().scaledToFill().frame(width: 435, height: 600)
                    .visualEffect { v, proxy in
                        // -1 at the left edge of the screen, 1 at the right edge (like scrollTransition's phase)
                        let f = proxy.frame(in: .scrollView(axis: .horizontal))
                        let w = proxy.bounds(of: .scrollView(axis: .horizontal))?.width ?? 402
                        let p = max(-1, min(1, (f.midX - w / 2) / (w / 2 + f.width / 2)))
                        return v.offset(x: -p * 60)   // photo is 60 pt wider than the card on each side
                    }
            }
            .clipShape(RoundedRectangle(cornerRadius: 8))
    }
}

#Preview { ParallaxCards() }
