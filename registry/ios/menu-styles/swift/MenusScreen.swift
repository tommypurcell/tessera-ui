import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the 5 menus from
// MenusApp.swift as live tiles on a full phone screen (same 3.6 s Beat loop, each menu one tick after
// the one before), without the reel's title, number badges and code windows.
// To see it, change MenusApp to: WindowGroup { MenusScreen() }
struct MenusScreen: View {
  var body: some View {
    ZStack {
      REEL_BG.ignoresSafeArea()
      ScreenFit(width: 760) { h in
        Beat(step: 0.3) { t in
          let open = { (k: Int) in (t - k) % 12 < 6 }
          VStack(spacing: 18) {
            HStack(spacing: 16) {
              tile(350) { Menu1(open: open(0)) }
              tile(350) { Menu2(open: open(1)) }
            }
            HStack(spacing: 16) {
              tile(350) { Menu3(open: open(2)) }
              tile(350) { Menu5(open: open(4)) }
            }
            tile(716, glass: true) { Menu4(open: open(3)) }
          }
          .frame(width: 760, height: h)
        }
      }
    }
    .preferredColorScheme(.dark)
  }

  func tile<C: View>(_ w: CGFloat, glass: Bool = false, @ViewBuilder _ content: () -> C) -> some View {
    ZStack {
      if glass { Backdrop() } else { hex(0x0F1A33) }
      content().frame(maxWidth: .infinity, maxHeight: .infinity)
    }
    .frame(width: w, height: 430)
    .clipShape(RoundedRectangle(cornerRadius: 30, style: .continuous))
    .overlay(RoundedRectangle(cornerRadius: 30, style: .continuous).stroke(Color.white.opacity(0.08)))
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
