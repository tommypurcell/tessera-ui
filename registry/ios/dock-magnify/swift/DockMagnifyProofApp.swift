import SwiftUI

@main
struct DockMagnifyProofApp: App {
  var body: some Scene { WindowGroup { DayScreen() } }
}

// Dock Magnify: a tab bar where icons near the finger grow and lift, like the macOS dock.
// The whole show is a function of time (TimelineView), so the loop is exact.

let SLOW = 2.0
let LOOP = 16.0

func smooth(_ x: Double) -> Double { let c = min(max(x, 0), 1); return c * c * (3 - 2 * c) }
func ramp(_ t: Double, _ a: Double, _ b: Double) -> Double { smooth((t - a) / (b - a)) }

struct FingerDot: View {
  var body: some View {
    Circle().fill(.white.opacity(0.55)).frame(width: 40, height: 40)
      .overlay(Circle().stroke(.black.opacity(0.25), lineWidth: 1.5))
      .shadow(color: .black.opacity(0.25), radius: 6, y: 3)
  }
}

// MARK: data

struct Tab {
  let name: String, symbol: String
  let c1: Color, c2: Color
  let title: String, sub: String
  let big: String, bigLabel: String
  let rows: [(String, String, String, String)]   // symbol, title, subtitle, value
}

func rgb(_ r: Double, _ g: Double, _ b: Double) -> Color { Color(red: r / 255, green: g / 255, blue: b / 255) }

let TABS: [Tab] = [
  Tab(name: "Home", symbol: "house.fill", c1: rgb(59, 130, 246), c2: rgb(37, 99, 235), title: "Today", sub: "Wednesday 18 November",
      big: "74%", bigLabel: "of today's goals done",
      rows: [("figure.run", "Morning run", "5.2 km  ·  28 min", "+120"), ("book.fill", "Read 20 pages", "Deep Work", "+60"), ("drop.fill", "Drink water", "6 of 8 glasses", "+40")]),
  Tab(name: "Plan", symbol: "calendar", c1: rgb(251, 146, 60), c2: rgb(234, 88, 12), title: "Plan", sub: "3 things left this week",
      big: "12", bigLabel: "tasks scheduled",
      rows: [("pencil.and.list.clipboard", "Design review", "Thu  ·  10:00", "Team"), ("airplane", "Flight to Phuket", "Fri  ·  07:45", "TG 221"), ("fork.knife", "Dinner with Mia", "Sat  ·  19:30", "Soi 38")]),
  Tab(name: "Explore", symbol: "safari.fill", c1: rgb(52, 211, 153), c2: rgb(5, 150, 105), title: "Explore", sub: "Near you right now",
      big: "28", bigLabel: "places within 2 km",
      rows: [("cup.and.saucer.fill", "Roots Coffee", "0.3 km  ·  open", "4.8"), ("leaf.fill", "Lumpini Park", "1.1 km  ·  open", "4.7"), ("fork.knife", "Err Urban Rustic", "1.8 km  ·  open", "4.6")]),
  Tab(name: "Music", symbol: "music.note", c1: rgb(244, 114, 182), c2: rgb(219, 39, 119), title: "Music", sub: "Made for your morning",
      big: "142", bigLabel: "minutes listened this week",
      rows: [("play.circle.fill", "Golden Hour", "JVKE", "3:29"), ("play.circle.fill", "Sunroof", "Nicky Youre", "2:43"), ("play.circle.fill", "Heat Waves", "Glass Animals", "3:58")]),
  Tab(name: "Chat", symbol: "bubble.left.fill", c1: rgb(167, 139, 250), c2: rgb(109, 40, 217), title: "Chat", sub: "2 unread messages",
      big: "2", bigLabel: "new messages",
      rows: [("person.crop.circle.fill", "Mia Chen", "See you at 7!", "9:12"), ("person.crop.circle.fill", "Design team", "Final files are in", "8:40"), ("person.crop.circle.fill", "Dad", "Call me later", "Mon")]),
  Tab(name: "Me", symbol: "person.fill", c1: rgb(45, 212, 191), c2: rgb(13, 148, 136), title: "Profile", sub: "Tommy Purcell",
      big: "21", bigLabel: "day streak",
      rows: [("gearshape.fill", "Settings", "Account and privacy", ""), ("bell.fill", "Notifications", "Daily at 9:00", "On"), ("star.fill", "Pro plan", "Renews 4 Dec", "")]),
]

// MARK: timeline

struct Keys { let t: Double; let x: Double }
let PATH: [Keys] = [
  .init(t: 0, x: 45), .init(t: 1.0, x: 45), .init(t: 3.6, x: 345), .init(t: 5.4, x: 150),
  .init(t: 5.75, x: 221.5), .init(t: 6.4, x: 221.5),
  .init(t: 7.3, x: 60), .init(t: 7.5, x: 60), .init(t: 9.6, x: 345), .init(t: 10.85, x: 271.5), .init(t: 11.5, x: 271.5),
  .init(t: 12.3, x: 330), .init(t: 12.5, x: 330), .init(t: 14.05, x: 71.5), .init(t: 14.6, x: 71.5),
  .init(t: 16, x: 45),
]
func fingerX(_ t: Double) -> Double {
  for i in 0..<PATH.count - 1 where t >= PATH[i].t && t <= PATH[i + 1].t {
    let u = (t - PATH[i].t) / (PATH[i + 1].t - PATH[i].t)
    let e = 0.5 - 0.5 * cos(Double.pi * u)
    return PATH[i].x + (PATH[i + 1].x - PATH[i].x) * e
  }
  return PATH.last!.x
}
func seg(_ t: Double, _ a: Double, _ b: Double, _ i: Double, _ o: Double) -> Double { ramp(t, a, a + i) * (1 - ramp(t, b, b + o)) }
let TOUCHES: [(Double, Double)] = [(1.0, 6.2), (7.5, 11.3), (12.5, 14.4)]
// (activation time, tab index)
let TAPS: [(Double, Int)] = [(5.95, 3), (11.05, 4), (14.15, 0)]

struct Show {
  var fx = 0.0, m = 0.0, finger = 0.0, press = 0.0
  var page = 0, prev = 0, p = 1.0
  var bounceT: [Double] = Array(repeating: -1, count: 6)
}

func show(at t: Double) -> Show {
  var s = Show()
  s.fx = fingerX(t)
  s.finger = TOUCHES.map { seg(t, $0.0, $0.1, 0.35, 0.3) }.max()!
  s.m = TOUCHES.map { seg(t, $0.0, $0.1, 0.45, 0.9) }.max()!
  s.press = TAPS.map { ramp(t, $0.0 - 0.2, $0.0 - 0.05) * (1 - ramp(t, $0.0 + 0.15, $0.0 + 0.3)) }.max()!
  var cur = 0, last = 0, when = -10.0
  for (ta, ti) in TAPS where t >= ta { last = cur; cur = ti; when = ta }
  // wrap: the last tap of the loop returns to tab 0, which is also the state before the first tap
  if when < 0 { cur = 0; last = 0 }
  s.page = cur; s.prev = last; s.p = ramp(t, when, when + 0.8)
  if t < 5.95 { s.page = 0; s.prev = 0; s.p = 1 }
  for (ta, ti) in TAPS where t >= ta { s.bounceT[ti] = t - ta }
  return s
}

// MARK: the dock

struct Dock: View {
  let s: Show
  let width: CGFloat
  let baseSize: CGFloat = 40, gap: CGFloat = 10

  func layout() -> (n: Int, g: [CGFloat], size: [CGFloat], c: [CGFloat], shift: CGFloat, m: CGFloat) {
    let n = TABS.count
    let total0 = CGFloat(n) * baseSize + CGFloat(n - 1) * gap
    let left0 = (width - total0) / 2
    let B = (0..<n).map { left0 + baseSize / 2 + CGFloat($0) * (baseSize + gap) }
    let fx = min(max(CGFloat(s.fx), B[0]), B[n - 1])
    let m = CGFloat(s.m)
    // the magnification: a smooth bell around the finger
    let g = B.map { exp(-pow(($0 - fx) / 58, 2)) }
    let size = g.map { baseSize * (1 + 0.8 * m * $0) }
    let total = size.reduce(0, +) + CGFloat(n - 1) * gap
    var c: [CGFloat] = []
    var x = (width - total) / 2
    for i in 0..<n { c.append(x + size[i] / 2); x += size[i] + gap }
    // keep the icon under the finger under the finger
    var disp = c[n - 1]
    for i in 0..<n - 1 where fx >= B[i] && fx <= B[i + 1] {
      let u = (fx - B[i]) / (B[i + 1] - B[i]); disp = c[i] + (c[i + 1] - c[i]) * u
    }
    var shift = (fx - disp) * m
    let pl = c[0] - size[0] / 2 - 14 + shift, pr = c[n - 1] + size[n - 1] / 2 + 14 + shift
    if pl < 10 { shift += 10 - pl }
    if pr > width - 10 { shift -= pr - (width - 10) }
    return (n, g, size, c, shift, m)
  }

  var body: some View {
    let (n, g, size, c, shift, m) = layout()
    let peak = g.indices.max(by: { g[$0] < g[$1] })!
    let pillL = c[0] - size[0] / 2 - 14 + shift, pillR = c[n - 1] + size[n - 1] / 2 + 14 + shift

    ZStack(alignment: .bottomLeading) {
      RoundedRectangle(cornerRadius: 30, style: .continuous)
        .fill(.white.opacity(0.88))
        .overlay(RoundedRectangle(cornerRadius: 30, style: .continuous).stroke(.black.opacity(0.06), lineWidth: 1))
        .shadow(color: .black.opacity(0.08), radius: 2, y: 1)
        .shadow(color: .black.opacity(0.14), radius: 20, y: 10)
        .frame(width: pillR - pillL, height: 68)
        .offset(x: pillL)
      ForEach(0..<n, id: \.self) { i in
        let b = s.bounceT[i]
        let hop = b >= 0 ? 30 * exp(-3.2 * b) * abs(sin(Double.pi * 2.1 * b)) : 0
        let lift = 12 * m * g[i] + CGFloat(hop)
        icon(i, size[i])
          .position(x: c[i] + shift, y: 68)
          .offset(y: -(14 + size[i] / 2) - lift)
          .zIndex(Double(g[i]))
        // selected dot
        Circle().fill(.black.opacity(0.35)).frame(width: 4, height: 4)
          .opacity(i == s.page ? 1 : 0)
          .position(x: c[i] + shift, y: 62)
        if i == peak {
          let a = Double(ramp(Double(g[i]) * Double(m), 0.45, 0.8))
          Text(TABS[i].name).font(.system(size: 13, weight: .semibold)).foregroundStyle(.white)
            .padding(.horizontal, 12).frame(height: 28)
            .background(Capsule().fill(Color(white: 0.12).opacity(0.92)))
            .shadow(color: .black.opacity(0.2), radius: 6, y: 3)
            .position(x: c[i] + shift, y: 68)
            .offset(y: -(14 + size[i] + 24) - lift)
            .opacity(a).scaleEffect(0.8 + 0.2 * a)
            .zIndex(10)
        }
      }
    }
    .frame(width: width, height: 68, alignment: .bottomLeading)
  }

  func icon(_ i: Int, _ size: CGFloat) -> some View {
    let t = TABS[i]
    return RoundedRectangle(cornerRadius: size * 0.27, style: .continuous)
      .fill(LinearGradient(colors: [t.c1, t.c2], startPoint: .top, endPoint: .bottom))
      .overlay(RoundedRectangle(cornerRadius: size * 0.27, style: .continuous).stroke(.white.opacity(0.35), lineWidth: 1).blendMode(.plusLighter))
      .overlay(Image(systemName: t.symbol).font(.system(size: size * 0.46, weight: .semibold)).foregroundStyle(.white))
      .frame(width: size, height: size)
      .shadow(color: t.c2.opacity(0.35), radius: size * 0.12, y: size * 0.06)
  }
}

// MARK: pages

struct Page: View {
  let t: Tab
  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .top) {
        VStack(alignment: .leading, spacing: 4) {
          Text(t.sub.uppercased()).font(.system(size: 12, weight: .semibold)).kerning(1).foregroundStyle(Color(white: 0.5))
          Text(t.title).font(.system(size: 34, weight: .bold)).kerning(-0.8)
        }
        Spacer()
        Circle().fill(LinearGradient(colors: [rgb(251, 146, 60), rgb(236, 72, 153)], startPoint: .topLeading, endPoint: .bottomTrailing))
          .frame(width: 40, height: 40)
          .overlay(Text("T").font(.system(size: 17, weight: .bold)).foregroundStyle(.white))
      }
      .padding(.horizontal, 24)

      // hero card
      ZStack(alignment: .bottomLeading) {
        RoundedRectangle(cornerRadius: 28, style: .continuous)
          .fill(LinearGradient(colors: [t.c1, t.c2], startPoint: .topLeading, endPoint: .bottomTrailing))
        Circle().fill(.white.opacity(0.14)).frame(width: 220, height: 220).offset(x: 190, y: -70)
        Circle().fill(.white.opacity(0.1)).frame(width: 120, height: 120).offset(x: 130, y: 60)
        Image(systemName: t.symbol).font(.system(size: 64, weight: .semibold)).foregroundStyle(.white.opacity(0.9))
          .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topTrailing).padding(26)
        VStack(alignment: .leading, spacing: 2) {
          Text(t.big).font(.system(size: 58, weight: .bold)).kerning(-1.5)
          Text(t.bigLabel).font(.system(size: 16, weight: .medium)).opacity(0.85)
        }
        .foregroundStyle(.white).padding(24)
      }
      .frame(height: 200)
      .shadow(color: t.c2.opacity(0.3), radius: 18, y: 12)
      .padding(.horizontal, 24).padding(.top, 24)

      // rows
      VStack(spacing: 0) {
        ForEach(0..<t.rows.count, id: \.self) { i in
          let r = t.rows[i]
          HStack(spacing: 14) {
            Circle().fill(t.c1.opacity(0.14)).frame(width: 44, height: 44)
              .overlay(Image(systemName: r.0).font(.system(size: 19, weight: .semibold)).foregroundStyle(t.c2))
            VStack(alignment: .leading, spacing: 2) {
              Text(r.1).font(.system(size: 16, weight: .semibold))
              Text(r.2).font(.system(size: 13)).foregroundStyle(Color(white: 0.5))
            }
            Spacer()
            Text(r.3).font(.system(size: 15, weight: .semibold)).foregroundStyle(t.c2)
          }
          .padding(.horizontal, 16).frame(height: 68)
        }
      }
      .background(RoundedRectangle(cornerRadius: 24, style: .continuous).fill(.white))
      .shadow(color: .black.opacity(0.04), radius: 2, y: 1)
      .shadow(color: .black.opacity(0.06), radius: 14, y: 6)
      .padding(.horizontal, 24).padding(.top, 20)
      Spacer(minLength: 0)
    }
    .foregroundStyle(Color(white: 0.08))
  }
}

struct DayScreen: View {
  var body: some View {
    TimelineView(.animation) { ctx in
      let t = (ctx.date.timeIntervalSinceReferenceDate / SLOW).truncatingRemainder(dividingBy: LOOP)
      let s = show(at: t)
      GeometryReader { geo in
        ZStack(alignment: .top) {
          // pages: the new one slides in from the side, the old one fades out
          let dir: CGFloat = s.page >= s.prev ? 1 : -1
          let p = CGFloat(s.p)
          if s.p < 1 { Page(t: TABS[s.prev]).offset(x: -dir * 50 * p).opacity(1 - min(1, Double(p) * 2.5)).scaleEffect(1 - 0.03 * p) }
          Page(t: TABS[s.page]).offset(x: dir * 50 * (1 - p)).opacity(s.p < 1 ? Double(p) : 1)

          Dock(s: s, width: geo.size.width)
            .frame(maxHeight: .infinity, alignment: .bottom).padding(.bottom, 8)

          FingerDot()
            .scaleEffect(0.6 + 0.4 * s.finger - 0.15 * s.press)
            .opacity(s.finger)
            .position(x: s.fx, y: geo.size.height - 8 - 34)
            .allowsHitTesting(false)
        }
        .frame(width: geo.size.width, height: geo.size.height)
      }
    }
    .padding(.top, 8)
    .background(Color(red: 0.955, green: 0.96, blue: 0.975).ignoresSafeArea())
    .preferredColorScheme(.light)
  }
}
