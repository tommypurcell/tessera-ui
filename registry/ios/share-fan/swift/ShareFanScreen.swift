import SwiftUI

// Tessera preview screen (added for the library, not in the original project): ShareDemo's share button
// and fan on a full phone screen, on the same 6 s clock (tap at 0.7 s, each icon lights in turn,
// fold at 4.7 s), without the reel's title, code windows or the drawn finger.
// To see it, change ShareFanApp to: WindowGroup { ShareFanScreen() }
struct ShareFanScreen: View {
  var body: some View {
    ZStack {
      RadialGradient(colors: [hex(0x1E2A4F), hex(0x0F1A33)], center: UnitPoint(x: 0.5, y: 0.62), startRadius: 20, endRadius: 520)
        .ignoresSafeArea()
      ScreenFit(width: 1080) { h in
        TimelineView(.animation) { ctx in
          let t = ctx.date.timeIntervalSince1970.truncatingRemainder(dividingBy: PERIOD)
          let open = t >= 0.8 && t < 4.8
          let down = pressed(t)
          ZStack {
            Fan(open: open, hover: hoverAt(t))
            Image(systemName: open ? "xmark" : "square.and.arrow.up")
              .contentTransition(.symbolEffect(.replace))
              .font(.system(size: 64, weight: .bold))
              .foregroundStyle(.white)
              .frame(width: 184, height: 184)
              .background(Circle().fill(LinearGradient(colors: [hex(0x818CF8), hex(0x7C3AED)], startPoint: .topLeading, endPoint: .bottomTrailing)))
              .overlay(Circle().stroke(Color.white.opacity(0.25), lineWidth: 2))
              .shadow(color: hex(0x7C3AED).opacity(0.5), radius: 30, y: 12)
              .scaleEffect(down ? 0.9 : 1)
              .animation(.spring(duration: 0.3, bounce: 0.5), value: down)
              .animation(.smooth(duration: 0.3), value: open)
          }
          .position(x: 540, y: h * 0.6)
        }
        .frame(width: 1080, height: h)
      }
    }
    .preferredColorScheme(.dark)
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
