import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the glass weather
// carousel on a full phone screen over the drifting blobs, driven by the reel's Show (one snap every
// 2 s, 8 s loop), without the reel's title, code windows or scripted finger.
// To see it, change GlassCarouselApp to: WindowGroup { GlassCarouselScreen() }
struct GlassCarouselScreen: View {
  @State private var show = Show()
  var body: some View {
    @Bindable var show = show
    ZStack {
      ScreenFit(width: HERO.width) { h in
        Blobs()
          .frame(width: HERO.width, height: HERO.height)
          .scaleEffect(max(1, h / HERO.height))
          .frame(width: HERO.width, height: h)
      }
      .ignoresSafeArea()
      ScreenFit(width: 800) { h in
        let cy = h * 0.5
        ZStack(alignment: .topLeading) {
          VStack(alignment: .leading, spacing: 8) {
            Text("Your cities").font(.system(size: 68, weight: .bold)).kerning(-1).foregroundStyle(.white)
            Text("3 places").font(.system(size: 32)).foregroundStyle(.white.opacity(0.7))
          }
          .padding(.leading, 44).padding(.top, 40)
          Carousel(pos: $show.pos)
            .frame(width: HERO.width, height: CARD.height + 40)
            .position(x: 400, y: cy)
          HStack(spacing: 12) {
            ForEach(0 ..< 3, id: \.self) { i in
              Capsule().fill(.white.opacity(i == show.page ? 1 : 0.45)).frame(width: i == show.page ? 40 : 12, height: 12)
            }
          }
          .frame(width: 800).position(x: 400, y: cy + CARD.height / 2 + 70)
        }
        .frame(width: 800, height: h, alignment: .topLeading)
      }
    }
    .preferredColorScheme(.dark)
    .task { await show.run() }
  }
}

// Lays out a canvas `width` points wide (the reel's own units) and scales it to the screen width.
// `content` gets the canvas height that fills the screen.
private struct ScreenFit<Content: View>: View {
  let width: CGFloat
  @ViewBuilder let content: (CGFloat) -> Content
  var body: some View {
    GeometryReader { geo in
      let s = geo.size.width / width
      content(geo.size.height / s)
        .frame(width: width, height: geo.size.height / s, alignment: .topLeading)
        .scaleEffect(s, anchor: .topLeading)
        .frame(width: geo.size.width, height: geo.size.height, alignment: .topLeading)
    }
  }
}
