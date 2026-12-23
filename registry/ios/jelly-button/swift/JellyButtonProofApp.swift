import SwiftUI

@main
struct JellyButtonProofApp: App {
  var body: some Scene { WindowGroup { QuickLogScreen() } }
}

// Jelly Button: tiles that squish when pressed, stretch when dragged and wobble back with spring physics.
// A tiny spring simulation runs per tile; everything is a function of time so the loop is exact.

let SLOW = 2.0
let LOOP = 16.0

func smooth(_ x: Double) -> Double { let c = min(max(x, 0), 1); return c * c * (3 - 2 * c) }
func ramp(_ t: Double, _ a: Double, _ b: Double) -> Double { smooth((t - a) / (b - a)) }
func rgb(_ r: Double, _ g: Double, _ b: Double) -> Color { Color(red: r / 255, green: g / 255, blue: b / 255) }

struct FingerDot: View {
  var body: some View {
    Circle().fill(.white.opacity(0.55)).frame(width: 40, height: 40)
      .overlay(Circle().stroke(.black.opacity(0.25), lineWidth: 1.5))
      .shadow(color: .black.opacity(0.25), radius: 6, y: 3)
  }
}

// MARK: tiles

struct TileInfo {
  let name: String, sub: String, symbol: String
  let top: Color, bottom: Color
  let center: CGPoint, size: CGSize
}
let TILES: [TileInfo] = [
  TileInfo(name: "Water", sub: "1.5 of 2 L", symbol: "drop.fill", top: rgb(125, 211, 252), bottom: rgb(14, 165, 233), center: CGPoint(x: 106.5, y: 95), size: CGSize(width: 165, height: 190)),
  TileInfo(name: "Workout", sub: "32 min today", symbol: "flame.fill", top: rgb(253, 164, 175), bottom: rgb(244, 63, 94), center: CGPoint(x: 286.5, y: 95), size: CGSize(width: 165, height: 190)),
  TileInfo(name: "Focus", sub: "2 sessions", symbol: "brain.head.profile", top: rgb(196, 181, 253), bottom: rgb(124, 58, 237), center: CGPoint(x: 106.5, y: 300), size: CGSize(width: 165, height: 190)),
  TileInfo(name: "Sleep", sub: "7 h 40 min", symbol: "moon.stars.fill", top: rgb(110, 231, 183), bottom: rgb(5, 150, 105), center: CGPoint(x: 286.5, y: 300), size: CGSize(width: 165, height: 190)),
  TileInfo(name: "Log activity", sub: "", symbol: "plus", top: rgb(253, 224, 71), bottom: rgb(249, 115, 22), center: CGPoint(x: 196.5, y: 454), size: CGSize(width: 345, height: 84)),
]

// MARK: touches

struct Way { let t: Double; let x: Double; let y: Double }
struct Touch {
  let b: Int, t0: Double, t1: Double
  let hold: Bool           // slow squeeze: squish keeps deepening
  let way: [Way]           // finger offset from the tile centre
  var drag: Bool { way.count > 2 }
}
let TOUCHES: [Touch] = [
  Touch(b: 0, t0: 0.7, t1: 1.05, hold: false, way: [Way(t: 0, x: 18, y: -14), Way(t: 20, x: 18, y: -14)]),
  Touch(b: 1, t0: 2.4, t1: 2.75, hold: false, way: [Way(t: 0, x: -12, y: 16), Way(t: 20, x: -12, y: 16)]),
  Touch(b: 2, t0: 4.0, t1: 6.5, hold: true, way: [Way(t: 0, x: 0, y: 0), Way(t: 20, x: 0, y: 0)]),
  Touch(b: 3, t0: 8.0, t1: 11.7, hold: false, way: [Way(t: 8.0, x: 0, y: 0), Way(t: 8.5, x: 0, y: 0), Way(t: 9.5, x: -72, y: -46), Way(t: 10.7, x: 26, y: 30), Way(t: 11.5, x: -58, y: -22), Way(t: 11.7, x: -58, y: -22)]),
  Touch(b: 4, t0: 13.0, t1: 13.5, hold: false, way: [Way(t: 0, x: 30, y: 4), Way(t: 20, x: 30, y: 4)]),
]

func fingerOffset(_ tc: Touch, _ t: Double) -> CGPoint {
  let w = tc.way
  if t <= w[0].t { return CGPoint(x: w[0].x, y: w[0].y) }
  for i in 0..<w.count - 1 where t <= w[i + 1].t {
    let u = (t - w[i].t) / (w[i + 1].t - w[i].t)
    let e = 0.5 - 0.5 * cos(Double.pi * u)
    return CGPoint(x: w[i].x + (w[i + 1].x - w[i].x) * e, y: w[i].y + (w[i + 1].y - w[i].y) * e)
  }
  return CGPoint(x: w.last!.x, y: w.last!.y)
}

// MARK: the spring simulation

struct Jelly { var q = 0.0, qv = 0.0, ox = 0.0, oy = 0.0, vx = 0.0, vy = 0.0 }

func simulate(upTo T: Double) -> [Jelly] {
  var j = Array(repeating: Jelly(), count: TILES.count)
  let dt = 1.0 / 240
  let kq = pow(2 * Double.pi * 2.7, 2), cq = 2 * 0.17 * 2 * Double.pi * 2.7     // squash spring, bouncy
  let ko = pow(2 * Double.pi * 1.7, 2), co = 2 * 0.24 * 2 * Double.pi * 1.7     // drag follow spring
  var t = 0.0
  while t < T {
    for tc in TOUCHES {
      let i = tc.b
      let down = t >= tc.t0 && t < tc.t1
      var qT = 0.0, oxT = 0.0, oyT = 0.0
      if down {
        qT = tc.drag ? 0.14 : (tc.hold ? 0.2 + 0.2 * smooth((t - tc.t0) / 1.8) : (i == 4 ? 0.3 : 0.24))
        if tc.drag { let f = fingerOffset(tc, t); oxT = f.x * 0.85; oyT = f.y * 0.85 }
      }
      j[i].qv += (-kq * (j[i].q - qT) - cq * j[i].qv) * dt; j[i].q += j[i].qv * dt
      j[i].vx += (-ko * (j[i].ox - oxT) - co * j[i].vx) * dt; j[i].ox += j[i].vx * dt
      j[i].vy += (-ko * (j[i].oy - oyT) - co * j[i].vy) * dt; j[i].oy += j[i].vy * dt
    }
    t += dt
  }
  return j
}

// MARK: views

struct JellyTile: View {
  let info: TileInfo
  let j: Jelly
  let wide: Bool
  var label2: Double = 0

  var body: some View {
    let q = CGFloat(j.q)
    // squash: press makes it wider and shorter; the overshoot after release makes it taller and thinner
    // stretch: the faster it moves, the more it stretches along that direction
    let vx = CGFloat(abs(j.vx)), vy = CGFloat(abs(j.vy))
    let sx = (1 + 0.5 * q) * (1 + min(vx * 0.0011, 0.3)) * (1 - min(vy * 0.0005, 0.12))
    let sy = (1 - q) * (1 + min(vy * 0.0011, 0.3)) * (1 - min(vx * 0.0005, 0.12))
    let lean = Double(max(-9, min(9, j.vx * 0.014)))

    shape
      .scaleEffect(x: sx, y: sy, anchor: .bottom)
      .rotationEffect(.degrees(lean), anchor: .bottom)
      .offset(x: CGFloat(j.ox), y: CGFloat(j.oy))
  }

  var shape: some View {
    let r: CGFloat = wide ? 34 : 46
    return ZStack {
      RoundedRectangle(cornerRadius: r, style: .continuous)
        .fill(LinearGradient(colors: [info.top, info.bottom], startPoint: .top, endPoint: .bottom))
      // jelly depth: darker rim, bright top gloss
      RoundedRectangle(cornerRadius: r, style: .continuous)
        .strokeBorder(LinearGradient(colors: [.white.opacity(0.65), .white.opacity(0.0), info.bottom.opacity(0.0), .white.opacity(0.25)], startPoint: .top, endPoint: .bottom), lineWidth: 2)
      RoundedRectangle(cornerRadius: r - 10, style: .continuous)
        .fill(LinearGradient(colors: [.white.opacity(0.55), .white.opacity(0.0)], startPoint: .top, endPoint: .bottom))
        .frame(width: info.size.width - 34, height: info.size.height * 0.34)
        .frame(maxHeight: .infinity, alignment: .top).padding(.top, 9)
      content
    }
    .frame(width: info.size.width, height: info.size.height)
    .shadow(color: info.bottom.opacity(0.5), radius: 22, y: 16)
    .shadow(color: info.bottom.opacity(0.35), radius: 3, y: 3)
  }

  @ViewBuilder var content: some View {
    if wide {
      ZStack {
        HStack(spacing: 10) {
          Image(systemName: "plus").font(.system(size: 22, weight: .bold))
          Text("Log activity").font(.system(size: 22, weight: .bold))
        }.opacity(1 - label2)
        HStack(spacing: 10) {
          Image(systemName: "checkmark.circle.fill").font(.system(size: 24, weight: .bold))
          Text("Logged").font(.system(size: 22, weight: .bold))
        }.opacity(label2)
      }
      .foregroundStyle(.white).shadow(color: .black.opacity(0.18), radius: 3, y: 2)
    } else {
      VStack(alignment: .leading, spacing: 0) {
        Image(systemName: info.symbol).font(.system(size: 40, weight: .semibold))
        Spacer()
        Text(info.name).font(.system(size: 22, weight: .bold)).kerning(-0.3)
        Text(info.sub).font(.system(size: 14, weight: .medium)).opacity(0.85)
      }
      .foregroundStyle(.white).shadow(color: .black.opacity(0.15), radius: 3, y: 2)
      .padding(20).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
  }
}

struct Stage: View {
  let t: Double
  var body: some View {
    let j = simulate(upTo: t)
    let label2 = ramp(t, 13.5, 13.8) * (1 - ramp(t, 15.0, 15.4))
    ZStack(alignment: .topLeading) {
      ForEach(0..<TILES.count, id: \.self) { i in
        let down = TOUCHES.contains { $0.b == i && t >= $0.t0 && t < $0.t1 + 0.6 }
        JellyTile(info: TILES[i], j: j[i], wide: i == 4, label2: i == 4 ? label2 : 0)
          .position(TILES[i].center)
          .zIndex(down ? 1 : 0)
      }
      ForEach(0..<TOUCHES.count, id: \.self) { k in
        let tc = TOUCHES[k]
        let a = ramp(t, tc.t0 - 0.25, tc.t0) * (1 - ramp(t, tc.t1, tc.t1 + 0.25))
        let c = TILES[tc.b].center, f = fingerOffset(tc, t)
        // the finger carries the tile along with it while dragging
        FingerDot()
          .scaleEffect(0.6 + 0.4 * a - (t >= tc.t0 && t < tc.t1 ? 0.15 : 0))
          .opacity(a)
          .position(x: c.x + f.x, y: c.y + f.y)
          .zIndex(5)
      }
    }
    .frame(width: 393, height: 500)
  }
}

struct QuickLogScreen: View {
  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .top) {
        VStack(alignment: .leading, spacing: 4) {
          Text("TUESDAY 18 NOVEMBER").font(.system(size: 12, weight: .semibold)).kerning(1).foregroundStyle(Color(white: 0.55))
          Text("Quick log").font(.system(size: 34, weight: .bold)).kerning(-0.8)
        }
        Spacer()
        Circle().fill(LinearGradient(colors: [rgb(251, 146, 60), rgb(236, 72, 153)], startPoint: .topLeading, endPoint: .bottomTrailing))
          .frame(width: 40, height: 40)
          .overlay(Text("T").font(.system(size: 17, weight: .bold)))
      }
      .padding(.horizontal, 24).padding(.top, 8)

      TimelineView(.animation) { ctx in
        Stage(t: (ctx.date.timeIntervalSinceReferenceDate / SLOW).truncatingRemainder(dividingBy: LOOP))
      }
      .frame(width: 393, height: 500).padding(.top, 22)

      Spacer(minLength: 0)

      // streak card
      VStack(alignment: .leading, spacing: 12) {
        HStack {
          Text("12 day streak").font(.system(size: 16, weight: .semibold))
          Spacer()
          Text("Best 21").font(.system(size: 14)).foregroundStyle(Color(white: 0.55))
        }
        HStack(spacing: 8) {
          ForEach(Array("MTWTFSS".enumerated()), id: \.offset) { i, d in
            VStack(spacing: 6) {
              Circle().fill(i < 2 ? rgb(251, 146, 60) : Color.white.opacity(0.1)).frame(width: 10, height: 10)
              Text(String(d)).font(.system(size: 11, weight: .medium)).foregroundStyle(Color(white: 0.5))
            }.frame(maxWidth: .infinity)
          }
        }
      }
      .padding(18)
      .background(RoundedRectangle(cornerRadius: 24, style: .continuous).fill(.white.opacity(0.07)))
      .padding(.horizontal, 24).padding(.bottom, 8)
    }
    .foregroundStyle(.white)
    .padding(.top, 8)
    .background(
      ZStack {
        rgb(14, 15, 30)
        RadialGradient(colors: [rgb(99, 102, 241).opacity(0.28), .clear], center: .init(x: 0.5, y: 0.55), startRadius: 0, endRadius: 420)
      }.ignoresSafeArea()
    )
    .preferredColorScheme(.dark)
  }
}
