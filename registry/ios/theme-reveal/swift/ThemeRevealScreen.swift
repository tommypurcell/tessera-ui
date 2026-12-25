import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the Settings screen
// edge to edge on a phone, with the dark copy revealed by the same circle mask from the toggle
// (Show toggles at 1.5 s and 5 s of an 8 s loop). The circle is bigger (4600) so it covers the
// taller screen, and each copy's background runs under the status bar. No reel title, code windows or finger.
// To see it, change ThemeRevealApp to: WindowGroup { ThemeRevealScreen() }
struct ThemeRevealScreen: View {
  @State private var show = Show()
  var body: some View {
    ScreenFit(width: HERO.width) { h in
      ZStack(alignment: .topLeading) {
        page(.light, h)
        page(.dark, h)
          .mask {
            Circle().frame(width: 4600, height: 4600)
              .scaleEffect(show.dark ? 1 : 0.001)
              .position(toggleCenter)
          }
          .animation(.smooth(duration: 0.9), value: show.dark)
        Circle().stroke(hex(0x818CF8).opacity(0.6), lineWidth: 3)
          .frame(width: show.dark ? 4600 : 0, height: show.dark ? 4600 : 0)
          .position(toggleCenter)
          .animation(.smooth(duration: 0.9), value: show.dark)
          .allowsHitTesting(false)
      }
      .frame(width: HERO.width, height: h, alignment: .topLeading)
    }
    .environment(show)
    .preferredColorScheme(show.dark ? .dark : .light)
    .task { await show.run() }
  }

  // One copy of the page: the screen's background (stretched up under the status bar and down to the
  // home indicator) with the Settings screen on top.
  func page(_ t: Theme, _ h: CGFloat) -> some View {
    ZStack(alignment: .topLeading) {
      hex(t.bg).frame(width: HERO.width, height: h + 400).offset(y: -200)
      SettingsScreen(t: t)
    }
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
