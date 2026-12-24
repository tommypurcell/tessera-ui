import SwiftUI

// Tessera preview screen (added for the library, not in the original project): SolarScene on a full
// phone screen, edge to edge with no panel corners, driven by the same Show (Earth flies into the card
// at 6.2 s and home at 11.2 s of the 14 s loop), without the reel's title, code windows or finger.
// To see it, change SolarSystemApp to: WindowGroup { SolarSystemScreen() }
struct SolarSystemScreen: View {
  @State private var show = Show()
  @Namespace private var ns
  var body: some View {
    @Bindable var show = show
    ScreenFit(width: SCENE.width) { h in
      ZStack {
        Stars()
        ZStack(alignment: .topLeading) {
          cloud(0x7C3AED, 0.28, 760, 160, 760, 520)
          cloud(0x2563EB, 0.22, 140, 520, 700, 520)
          cloud(0xDB2777, 0.12, 520, 980, 900, 400)
          ForEach(WORLDS) { w in
            Ellipse().stroke(.white.opacity(0.14), lineWidth: 2)
              .frame(width: w.orbit * 2, height: w.orbit * 2 * TILT).position(SUN)
          }
          TimelineView(.animation) { t in
            let now = t.date.timeIntervalSince1970
            ZStack {
              Sun(time: now).zIndex(0)
              ForEach(WORLDS.filter { $0 != EARTH }) { w in
                Orbit(w).fixedSize().zIndex(sin(now * w.speed))
              }
            }
            .frame(width: 0, height: 0)
            .position(SUN)
          }
          ZStack {
            if show.picked != EARTH { Orbit(EARTH).fixedSize() }
          }
          .frame(width: 0, height: 0)
          .position(SUN)
          if show.cardOn {
            DetailCard(p: EARTH)
              .offset(x: CARD.minX, y: CARD.minY)
              .transition(.opacity.combined(with: .offset(y: 80)))
          }
          if let p = show.picked {
            Sphere(p).matchedGeometryEffect(id: p.name, in: ns)
              .frame(width: 280, height: 280)
              .position(EARTH_IN_CARD)
          }
        }
        .frame(width: SCENE.width, height: SCENE.height, alignment: .topLeading)
      }
      .frame(width: SCENE.width, height: h)
      .background(LinearGradient(colors: [hex(0x0B0A22), hex(0x03040C)], startPoint: .top, endPoint: .bottom))
    }
    .ignoresSafeArea()
    .environment(\.solarSpace, ns)
    .environment(\.pickedWorld, $show.picked)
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
