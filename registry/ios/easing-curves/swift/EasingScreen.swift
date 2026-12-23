import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the 8 easing lanes
// from Reel.swift on a full phone screen, without the reel's title, code window and footer.
// To see it, change App.swift to: WindowGroup { EasingScreen() }
struct EasingScreen: View {
  @State private var go = false
  var body: some View {
    ZStack {
      LinearGradient(colors: [hex(0x0D1A3A), hex(0x060B1A)], startPoint: .top, endPoint: .bottom)
        .ignoresSafeArea()
      ScreenFit(width: 1080) { h in
        VStack(alignment: .leading, spacing: 68) {
          ForEach(0 ..< CURVES.count, id: \.self) { i in
            Track(label: CURVES[i].label, curve: CURVES[i].curve, color: CURVES[i].color, go: go)
          }
        }
        .padding(.horizontal, 64)
        .frame(width: 1080, height: h)
      }
    }
    .preferredColorScheme(.dark)
    .task {
      while !Task.isCancelled {
        await nextBeat(2.4)   // there and back = one 4.8 s loop
        go.toggle()
      }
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

// Sleeps until the next wall-clock multiple of `step` seconds, so loops never drift.
private func nextBeat(_ step: Double) async {
  let t = Date().timeIntervalSince1970
  try? await Task.sleep(for: .seconds((floor(t / step) + 1) * step - t))
}
