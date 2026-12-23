import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the octopus app screen
// edge to edge (no fake status bar, phone frame or camera moves), with its own 10 s loop: an invisible
// finger leads the eyes around for 5 s, then the debug view shows the whole sheet sliding behind the
// frame. Same sheets, BlendedSprite and smoothing as the reel. The source's -live mode is the
// drag-it-yourself version.
// To see it, change SpriteSheetOctopusApp to: WindowGroup { OctopusScreen() }
struct OctopusScreen: View {
  @State private var show = Show()
  @State private var open = makeSheet(blink: false)
  @State private var shut = makeSheet(blink: true)
  var body: some View {
    let sheet = show.blink ? shut : open
    ScreenFit(width: SCREEN.width) { h in
      let c = CGPoint(x: SPRITE_C.x, y: h * 0.47)
      ZStack(alignment: .topLeading) {
        hex(0x0D1117)
        GridPaper()
        Image(uiImage: sheet)
          .opacity(show.debug ? 0.22 : 0)
          .offset(x: c.x - CELL / 2 - CGFloat(show.col) * CELL, y: c.y - CELL / 2 - CGFloat(show.row) * CELL)
        BlendedSprite(sheet: sheet, colF: show.colF, rowF: show.rowF)
          .offset(x: c.x - CELL / 2, y: c.y - CELL / 2)
        RoundedRectangle(cornerRadius: 8).stroke(hex(0x3FB950), lineWidth: 6)
          .frame(width: CELL, height: CELL)
          .shadow(color: hex(0x3FB950).opacity(0.7), radius: 16)
          .offset(x: c.x - CELL / 2, y: c.y - CELL / 2)
          .opacity(show.debug ? 1 : 0)
        Text("c\(show.col) · r\(show.row % N)")
          .font(.system(size: 30, weight: .semibold, design: .monospaced)).foregroundStyle(hex(0x0D1117))
          .padding(.horizontal, 16).padding(.vertical, 6)
          .background(Capsule().fill(hex(0x3FB950)))
          .frame(width: CELL)
          .offset(x: c.x - CELL / 2, y: c.y + CELL / 2 + 24)
          .opacity(show.debug ? 1 : 0)
      }
      .frame(width: SCREEN.width, height: h, alignment: .topLeading)
      .clipped()
    }
    .ignoresSafeArea()
    .preferredColorScheme(.dark)
    .task { await loop() }
  }

  // The finger works in the reel's screen space (sprite at SPRITE_C); only the drawing is moved.
  func loop() async {
    Task { await show.smooth() }
    let clock = ContinuousClock()
    let home = CGPoint(x: 500, y: 1500)
    show.finger = home
    show.look = home
    while !Task.isCancelled {
      let t0 = clock.now
      func at(_ s: Double) async { try? await clock.sleep(until: t0 + .seconds(s)) }
      show.finger = home
      Task {
        for (s, d) in [(2.2, 0.12), (4.6, 0.1), (4.82, 0.1), (8.0, 0.12)] {
          try? await clock.sleep(until: t0 + .seconds(s)); show.blink = true
          try? await clock.sleep(until: t0 + .seconds(s + d)); show.blink = false
        }
      }
      let path: [(Double, CGPoint)] = [
        (1.0, CGPoint(x: 200, y: 1060)), (1.8, CGPoint(x: 240, y: 700)), (2.6, CGPoint(x: 520, y: 640)),
        (3.4, CGPoint(x: 800, y: 700)), (4.2, CGPoint(x: 820, y: 1120)), (5.0, CGPoint(x: 500, y: 1500)),
        // debug view: the whole sheet slides behind the frame
        (6.1, CGPoint(x: 160, y: 1000)), (7.0, CGPoint(x: 500, y: 680)), (7.9, CGPoint(x: 840, y: 1040)),
        (9.0, CGPoint(x: 500, y: 1500)),
      ]
      var s = 0.2
      for (e, p) in path {
        if e == 6.1 { withAnimation(.smooth(duration: 0.5)) { show.debug = true } }
        await show.glide(t0, from: s, to: e, p)
        s = e + 0.08
        await at(s)
      }
      withAnimation(.smooth(duration: 0.4)) { show.debug = false }
      await at(10.0)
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
