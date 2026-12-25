import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the 8 transition tiles
// from Reel.swift on a full phone screen, without the reel's title, code window and footer.
// To see it, change App.swift to: WindowGroup { TransitionsScreen() }
struct TransitionsScreen: View {
  @State private var page = false
  var body: some View {
    ZStack {
      LinearGradient(colors: [hex(0x0D1A3A), hex(0x060B1A)], startPoint: .top, endPoint: .bottom)
        .ignoresSafeArea()
      ScreenFit(width: 1080) { h in
        VStack(spacing: 40) {
          HStack(spacing: 0) {
            cell(".slide") { Tile(t: .slide, page: page, tint: hex(TINTS[0])) }
            cell(".opacity") { Tile(t: .opacity, page: page, tint: hex(TINTS[1])) }
          }
          HStack(spacing: 0) {
            cell(".scale") { Tile(t: .scale, page: page, tint: hex(TINTS[2])) }
            cell(".move(edge: .bottom)") { Tile(t: .move(edge: .bottom), page: page, tint: hex(TINTS[3])) }
          }
          HStack(spacing: 0) {
            cell(".push(from: .trailing)") { Tile(t: .push(from: .trailing), page: page, tint: hex(TINTS[4])) }
            cell("asymmetric") {
              Tile(t: AsymmetricTransition(insertion: .scale, removal: .opacity), page: page, tint: hex(TINTS[5]))
            }
          }
          HStack(spacing: 0) {
            cell(".blurReplace") { Tile(t: .blurReplace, page: page, tint: hex(TINTS[6])) }
            cell("matchedGeometryEffect") { HeroTile(page: page, tint: hex(TINTS[7])) }
          }
        }
        .frame(width: 1080, height: h)
      }
    }
    .preferredColorScheme(.dark)
    .task {
      while !Task.isCancelled {
        await nextBeat(2)   // flips every 2 s: one 4 s loop
        withAnimation(.smooth(duration: 0.8)) { page.toggle() }
      }
    }
  }

  // One tile: the 150 × 280 mini screen, clipped to a rounded card and drawn 1.4× bigger, with its name.
  func cell<C: View>(_ label: String, @ViewBuilder _ content: () -> C) -> some View {
    VStack(spacing: 18) {
      content()
        .frame(width: 150, height: 280)
        .background(hex(0x1E293B))
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 20, style: .continuous).stroke(Color.white.opacity(0.12), lineWidth: 1))
        .scaleEffect(1.4)
        .frame(width: 210, height: 392)
      Text(label)
        .font(.system(size: 26, weight: .medium, design: .monospaced))
        .foregroundStyle(hex(0x94A3B8))
    }
    .frame(width: 480)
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
