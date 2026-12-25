import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the travel card on a
// full phone screen, driven by the same Show timing as the reel (tap at 1.1 s and 6.1 s, 9 s loop),
// without the reel's title, code windows or scripted finger.
// To see it, change CardRevealApp to: WindowGroup { CardRevealScreen() }
struct CardRevealScreen: View {
  @State private var show = Show()
  var body: some View {
    ZStack {
      LinearGradient(colors: [hex(0x14122B), hex(0x07060F)], startPoint: .top, endPoint: .bottom)
        .ignoresSafeArea()
      ScreenFit(width: 760) { h in
        let c = CGPoint(x: 380, y: h / 2)
        ZStack(alignment: .topLeading) {
          Ellipse().fill(RadialGradient(colors: [hex(0x7C3AED).opacity(0.35), hex(0x7C3AED).opacity(0)], center: .center, startRadius: 0, endRadius: 450))
            .frame(width: 900, height: 700).blur(radius: 40)
            .position(x: c.x, y: c.y - 206)
          Ellipse().fill(RadialGradient(colors: [.black.opacity(0.7), .black.opacity(0)], center: .center, startRadius: 0, endRadius: 280))
            .frame(width: 560, height: 70).blur(radius: 16)
            .scaleEffect(show.lifted ? 0.85 : 1).opacity(show.lifted ? 0.6 : 1)
            .position(x: c.x, y: c.y + CH / 2 + 40)
          LiftingCard(tap: show.tap)
            .environment(\.revealed, show.open)
            .position(c)
        }
        .frame(width: 760, height: h)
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
