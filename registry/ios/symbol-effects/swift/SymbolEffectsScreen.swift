import SwiftUI

// Tessera preview screen (added for the library, not in the original project): the 8 symbol effects
// from Reel.swift as a 2 × 4 grid on a full phone screen, without the reel's title and code windows.
// To see it, change App.swift to: WindowGroup { SymbolEffectsScreen() }
let EFFECT_NAMES = [".bounce", ".pulse", ".variableColor", ".scale.up", ".wiggle", ".rotate", ".breathe", ".replace"]

struct SymbolEffectsScreen: View {
  @State private var tick = 0
  var body: some View {
    let on = tick.isMultiple(of: 2)
    let effects: [AnyView] = [
      AnyView(FX1(tick: tick, on: on)), AnyView(FX2(tick: tick, on: on)), AnyView(FX3(tick: tick, on: on)), AnyView(FX4(tick: tick, on: on)),
      AnyView(FX5(tick: tick, on: on)), AnyView(FX6(tick: tick, on: on)), AnyView(FX7(tick: tick, on: on)), AnyView(FX8(tick: tick, on: on)),
    ]
    ZStack {
      LinearGradient(colors: [hex(0x0D1A3A), hex(0x060B1A)], startPoint: .top, endPoint: .bottom)
        .ignoresSafeArea()
      ScreenFit(width: 1080) { h in
        VStack(spacing: 60) {
          ForEach(0 ..< 4, id: \.self) { row in
            HStack(spacing: 48) {
              ForEach(0 ..< 2, id: \.self) { col in
                let i = row * 2 + col
                VStack(spacing: 22) {
                  effects[i]
                    .font(.system(size: 132, weight: .semibold))
                    .foregroundStyle(hex(TINTS[i]))
                    .frame(width: 420, height: 330)
                    .background(RoundedRectangle(cornerRadius: 48, style: .continuous).fill(hex(TINTS[i]).opacity(0.12)))
                    .overlay(RoundedRectangle(cornerRadius: 48, style: .continuous).stroke(hex(TINTS[i]).opacity(0.25), lineWidth: 2))
                  Text(EFFECT_NAMES[i])
                    .font(.system(size: 30, weight: .medium, design: .monospaced))
                    .foregroundStyle(hex(0x94A3B8))
                }
              }
            }
          }
        }
        .frame(width: 1080, height: h)
      }
    }
    .preferredColorScheme(.dark)
    .task {
      while !Task.isCancelled {
        await nextBeat(2)   // `on` flips every tick, so the loop is 4 s
        tick += 1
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
