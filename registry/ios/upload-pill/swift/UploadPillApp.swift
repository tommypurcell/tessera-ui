import SwiftUI

@main
struct UploadPillApp: App {
  var body: some Scene { WindowGroup { UploadPillDemo() } }
}

// Upload Pill: drag a PDF onto a pill, it turns green ("Release to upload"),
// the file drops into a gooey bump, a percent counts up, then spinner → check → "Uploaded".
// Everything is a pure function of time t, so the loop plays the same way every time.

let UPLOAD_PILL_LOOP = 8.4

struct UploadPillDemo: View {
  @State private var start = Date()
  var body: some View {
    TimelineView(.animation) { tl in
      let t = tl.date.timeIntervalSince(start).truncatingRemainder(dividingBy: UPLOAD_PILL_LOOP)
      UploadScene(t: t)
    }
    .background(Color(hex: 0xF4EFF1))
    .ignoresSafeArea()
  }
}

struct UploadScene: View {
  var t: Double

  var body: some View {
    GeometryReader { geo in
      let c = CGPoint(x: geo.size.width / 2, y: geo.size.height / 2 + 40)

      // Phases (each goes 0 → 1)
      let drag = ease(uploadPillPhase(t, 0.4, 1.7))
      let hover = t > 1.25 && t < 2.05
      let drop = ease(uploadPillPhase(t, 2.0, 2.4))
      let bumpIn = backOut(uploadPillPhase(t, 2.05, 2.55))
      let up = ease(uploadPillPhase(t, 2.5, 4.9))
      let done = ease(uploadPillPhase(t, 4.9, 5.3))
      let checkPop = backOut(uploadPillPhase(t, 6.0, 6.3))
      let expand = backOut(uploadPillPhase(t, 6.35, 6.85))
      let fadeOut = uploadPillPhase(t, 7.8, 8.3)

      // Pill geometry
      let h: CGFloat = 56
      let w = uploadPillLerp(270, 160, expand)
      let pill = CGRect(x: c.x - w / 2, y: c.y - h / 2, width: w, height: h)
      let bumpH = 30 * bumpIn * (1 - done)
      let bump = CGRect(x: pill.minX + 50, y: pill.minY - bumpH, width: 66, height: bumpH + 30)

      // Fill colour: grey → hover green → grey → final green
      let fill = mix(hover ? 0xDDF0E4 : 0xE9E6E1, 0x1E8A4C, done)

      ZStack {
        // White outline ring, then the gooey fill on top
        Gooey(pill: pill, bump: bump, inset: 4, color: .white)
          .shadow(color: .black.opacity(0.08), radius: 14, y: 6)
        Gooey(pill: pill, bump: bump, inset: 0, color: fill)

        // Progress sweep, clipped to the pill
        ProgressSweep(p: up, show: t > 2.5 && done < 1)
          .frame(width: pill.width, height: pill.height)
          .clipShape(Capsule())
          .position(x: pill.midX, y: pill.midY)

        // Dashed "drop zone" outline while hovering
        Capsule()
          .stroke(Color(hex: 0x3A9D62), style: StrokeStyle(lineWidth: 1.5, dash: [5, 4]))
          .frame(width: pill.width - 6, height: pill.height - 6)
          .position(x: pill.midX, y: pill.midY)
          .opacity(hover ? 1 : 0)

        // Grey-phase contents: icon cell | label
        HStack(spacing: 0) {
          Image(systemName: "icloud.and.arrow.up")
            .font(.system(size: 17, weight: .medium))
            .foregroundStyle(Color(hex: 0x555555))
            .frame(width: 52)
            .opacity(1 - drop)
          Rectangle().fill(.white).frame(width: 3).opacity(1 - drop)
          Text(label)
            .font(.system(size: 16, weight: .semibold))
            .foregroundStyle(Color(hex: 0x2B2B2B))
            .padding(.leading, t > 2.4 ? 70 : 16)
            .opacity(t > 2.0 && t < 2.45 ? 0 : 1)
          Spacer(minLength: 0)
        }
        .frame(width: pill.width, height: pill.height)
        .position(x: pill.midX, y: pill.midY)
        .opacity(1 - done * 2)

        // Percent above the pill, it rides along with the progress
        Text("\(Int(up * 100))%")
          .font(.system(size: 14, weight: .semibold).monospacedDigit())
          .foregroundStyle(up >= 1 ? Color(hex: 0x1E8A4C) : Color(hex: 0x6E6E73))
          .position(x: pill.minX + max(83, up * pill.width - 16), y: pill.minY - bumpH - 16)
          .opacity(t > 2.5 && t < 5.1 ? 1 : 0)

        // Green-phase contents: spinner → check → "Uploaded"
        Circle()
          .trim(from: 0, to: 0.72)
          .stroke(.white, style: StrokeStyle(lineWidth: 3, lineCap: .round))
          .frame(width: 22, height: 22)
          .rotationEffect(.degrees(t * 520))
          .position(x: pill.midX, y: pill.midY)
          .opacity(t > 5.2 && t < 6.0 ? 1 : 0)

        HStack(spacing: 6) {
          Image(systemName: "checkmark")
            .font(.system(size: 17, weight: .bold))
            .scaleEffect(checkPop)
          if expand > 0.05 {
            Text("Uploaded")
              .font(.system(size: 16, weight: .semibold))
              .opacity(expand)
          }
        }
        .foregroundStyle(.white)
        .position(x: pill.midX, y: pill.midY)
        .opacity(t > 6.0 ? 1 : 0)

        Sparkles(p: uploadPillPhase(t, 6.5, 7.3))
          .position(x: pill.maxX - 8, y: pill.minY - 4)

        // The PDF card and the finger dragging it
        let start = CGPoint(x: c.x - 110, y: c.y - 190)
        let over = CGPoint(x: c.x - 62, y: c.y - 70)
        let inPill = CGPoint(x: bump.midX, y: pill.minY - bumpH * 0.15 + 4)
        let cardPos = t < 2.0 ? uploadPillLerp(start, over, drag) : uploadPillLerp(over, inPill, drop)
        let tilt = t < 2.0 ? uploadPillLerp(-12, -4, drag) : uploadPillLerp(-4, 0, drop)

        FileCard()
          .scaleEffect(uploadPillLerp(1, 0.62, drop))
          .rotationEffect(.degrees(tilt))
          .position(cardPos)
          .opacity((1 - done) * (1 - fadeOut))

        UploadPillFingerDot()
          .position(x: cardPos.x + 16, y: cardPos.y + 14)
          .opacity(min(uploadPillPhase(t, 0.1, 0.4), 1 - uploadPillPhase(t, 2.0, 2.3)))
      }
      .opacity(1 - fadeOut)
    }
  }

  var label: String {
    if t < 1.25 { return "Drop file to upload" }
    if t < 2.05 { return "Release to upload" }
    return "Q3-report.pdf"
  }
}

// Pill + bump merged into one blob: blur them together, then cut at 50% alpha.
struct Gooey: View {
  var pill: CGRect, bump: CGRect, inset: CGFloat, color: Color
  var body: some View {
    Canvas { ctx, _ in
      ctx.addFilter(.alphaThreshold(min: 0.5, color: color))
      ctx.addFilter(.blur(radius: 7))
      ctx.drawLayer { l in
        let p = pill.insetBy(dx: -inset, dy: -inset)
        l.fill(Path(roundedRect: p, cornerRadius: p.height / 2), with: .color(.black))
        if bump.height > 31 {
          let b = bump.insetBy(dx: -inset, dy: -inset)
          l.fill(Path(roundedRect: b, cornerRadius: 18 + inset), with: .color(.black))
        }
      }
    }
  }
}

struct ProgressSweep: View {
  var p: Double, show: Bool
  var body: some View {
    GeometryReader { g in
      HStack(spacing: 0) {
        Rectangle().fill(.white.opacity(0.45))
          .frame(width: g.size.width * p)
        Rectangle().fill(Color(hex: 0x1E8A4C))
          .frame(width: p > 0.01 ? 4 : 0)
        Spacer(minLength: 0)
      }
    }
    .opacity(show ? 1 : 0)
  }
}

struct FileCard: View {
  var body: some View {
    ZStack(alignment: .bottomLeading) {
      RoundedRectangle(cornerRadius: 10)
        .fill(.white)
        .frame(width: 60, height: 76)
        .shadow(color: .black.opacity(0.12), radius: 8, y: 4)
      VStack(alignment: .leading, spacing: 6) {
        Capsule().fill(Color(hex: 0xD9D9DE)).frame(width: 34, height: 4)
        Capsule().fill(Color(hex: 0xD9D9DE)).frame(width: 40, height: 4)
        Capsule().fill(Color(hex: 0xD9D9DE)).frame(width: 26, height: 4)
        Spacer()
      }
      .padding(.top, 14).padding(.leading, 10)
      .frame(width: 60, height: 76, alignment: .topLeading)
      Text("PDF")
        .font(.system(size: 9, weight: .heavy))
        .foregroundStyle(.white)
        .padding(.horizontal, 6).padding(.vertical, 3)
        .background(Color(hex: 0xE03131), in: RoundedRectangle(cornerRadius: 4))
        .padding(.leading, 8).padding(.bottom, 10)
    }
    .frame(width: 60, height: 76)
  }
}

struct UploadPillFingerDot: View {
  var body: some View {
    Circle()
      .fill(.white.opacity(0.85))
      .frame(width: 36, height: 36)
      .overlay(Circle().stroke(.black.opacity(0.12), lineWidth: 1))
      .shadow(color: .black.opacity(0.18), radius: 6, y: 2)
  }
}

struct Sparkles: View {
  var p: Double
  var body: some View {
    ZStack {
      ForEach(0..<7, id: \.self) { i in
        let a = Double(i) / 7 * .pi * 2
        Circle()
          .fill(i.isMultiple(of: 2) ? Color(hex: 0x1E8A4C) : Color(hex: 0x8FD3A8))
          .frame(width: 5, height: 5)
          .offset(x: cos(a) * 26 * p, y: sin(a) * 26 * p)
      }
    }
    .opacity(p > 0 && p < 1 ? 1 - p : 0)
  }
}

// MARK: - Math helpers

func uploadPillPhase(_ t: Double, _ a: Double, _ b: Double) -> Double { min(max((t - a) / (b - a), 0), 1) }
func ease(_ x: Double) -> Double { x < 0.5 ? 4 * x * x * x : 1 - pow(-2 * x + 2, 3) / 2 }
func backOut(_ x: Double) -> Double {
  if x <= 0 { return 0 }
  let c1 = 1.70158, c3 = c1 + 1
  return 1 + c3 * pow(x - 1, 3) + c1 * pow(x - 1, 2)
}
func uploadPillLerp(_ a: CGFloat, _ b: CGFloat, _ p: Double) -> CGFloat { a + (b - a) * p }
func uploadPillLerp(_ a: CGPoint, _ b: CGPoint, _ p: Double) -> CGPoint {
  CGPoint(x: uploadPillLerp(a.x, b.x, p), y: uploadPillLerp(a.y, b.y, p))
}
func mix(_ a: UInt32, _ b: UInt32, _ p: Double) -> Color {
  func ch(_ v: UInt32, _ s: UInt32) -> Double { Double((v >> s) & 0xFF) / 255 }
  return Color(red: ch(a, 16) + (ch(b, 16) - ch(a, 16)) * p,
               green: ch(a, 8) + (ch(b, 8) - ch(a, 8)) * p,
               blue: ch(a, 0) + (ch(b, 0) - ch(a, 0)) * p)
}

private extension Color {
  init(hex: UInt32) {
    self.init(red: Double((hex >> 16) & 0xFF) / 255,
              green: Double((hex >> 8) & 0xFF) / 255,
              blue: Double(hex & 0xFF) / 255)
  }
}
