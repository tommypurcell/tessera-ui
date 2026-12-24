import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the Upload files card
// centered on a phone screen, playing its own Show loop (three throws, about 10.6 s), without the
// reel's title and code windows. The card draws the reel's FingerDot; the preview recording swaps
// FingerDot for an empty view.
// To see it, change UploadHoopApp to: WindowGroup { UploadHoopScreen() }
struct UploadHoopScreen: View {
  var body: some View {
    ZStack {
      LinearGradient(colors: [hex(0x0D1A3A), hex(0x060B1A)], startPoint: .top, endPoint: .bottom)
        .ignoresSafeArea()
      ScreenFit(width: 1032) { h in
        UploadCard()
          .frame(width: 1032, height: h)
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
