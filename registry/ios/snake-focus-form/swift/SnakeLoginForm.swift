import SwiftUI

/// Snake login form: a magenta-to-red line under the focused field slithers on to the next field
/// as you "type", and finally wraps the Submit button. Autoplays a fake typing session; tap to replay.
/// SwiftUI take on @mikaelainalem's SVG + anime.js snake-highlight login form.
struct SnakeLoginForm: View {
    @State private var startedAt = Date.timeIntervalSinceReferenceDate
    private let email = Array("snake@charmer.co.in"), pass = 13
    // Timeline (s): empty form, type email, snake moves, type password, snake moves, hold, everything fades out
    private let tEmpty = 0.4, tEmail = 2.0, tMove1 = 0.8, tPass = 1.4, tMove2 = 1.0, tHold = 0.8, tFade = 0.4

    private func ease(_ x: Double) -> Double { let f = min(max(x, 0), 1); return f * f * (3 - 2 * f) }

    private let bg = Color(red: 0.25, green: 0.24, blue: 0.30)   // ~#3F3D4D, the whole screen

    var body: some View {
        GeometryReader { geo in
            TimelineView(.animation) { ctx in
                let total = tEmpty + tEmail + tMove1 + tPass + tMove2 + tHold + tFade
                let t = ((ctx.date.timeIntervalSinceReferenceDate - startedAt) / Reel.slow).truncatingRemainder(dividingBy: total)
                form(t, SnakePath(size: geo.size))
            }
        }
        .background(bg)
        .ignoresSafeArea()
        .contentShape(Rectangle())
        .onTapGesture { startedAt = Date.timeIntervalSinceReferenceDate }
    }

    private func form(_ time: Double, _ path: SnakePath) -> some View {
        let t = max(0, time - tEmpty)   // the loop starts (and ends) on the still, empty form
        let s1 = tEmail, s2 = s1 + tMove1, s3 = s2 + tPass, s4 = s3 + tMove2, s5 = s4 + tHold
        let typed = Int(min(1, t / (tEmail - 0.3)) * Double(email.count))
        let dots = t < s2 ? 0 : Int(min(1, (t - s2) / (tPass - 0.3)) * Double(pass))
        let ready = ease((t - (s4 - 0.3)) / 0.3)   // Submit brightens over 0.3 s as the outline closes
        let caret = Int(t * 2) % 2 == 0
        let fade = t > s5 ? max(0, 1 - (t - s5) / tFade) : 1   // text, dots and outline all fade out together

        // Snake window along the path, in points of path length (see SnakePath)
        var tail = 0.0, head = path.a
        if t < 0.5 { head = path.a * ease(t / 0.5) }
        let m1 = ease((t - s1) / tMove1), m2 = ease((t - s3) / tMove2)
        if t >= s1 { tail = path.cStart * m1; head = path.a + (path.cEnd - path.a) * m1 }
        if t >= s3 { tail = path.cStart + (path.dStart - path.cStart) * m2; head = path.cEnd + (path.total - path.cEnd) * m2 }

        let fieldW = path.x1 - path.x0
        return ZStack(alignment: .topLeading) {
            Group {
                Text("Email").fixedSize().position(x: path.x0 + 30, y: path.y1 - 74)
                Text("Password").fixedSize().position(x: path.x0 + 50, y: path.y2 - 74)
            }
            .font(.system(size: 21)).foregroundStyle(.white.opacity(0.7))
            Group {
                Text(String(email.prefix(typed)) + (t < s1 && caret ? "|" : ""))
                    .frame(width: fieldW, alignment: .leading).position(x: path.x0 + fieldW / 2, y: path.y1 - 28)
                Text(String(repeating: "•", count: dots) + (t >= s2 && t < s3 && caret ? "|" : ""))
                    .frame(width: fieldW, alignment: .leading).position(x: path.x0 + fieldW / 2, y: path.y2 - 28)
            }
            .font(.system(size: 30)).foregroundStyle(.white)
            .opacity(fade)
            Text("Submit").font(.system(size: 30, weight: .medium)).foregroundStyle(.white.opacity(0.3 + 0.7 * ready * fade))
                .position(x: (path.bx0 + path.bx1) / 2, y: path.by0 + path.rad)
            path.trim(from: tail / path.total, to: head / path.total)
                .stroke(LinearGradient(colors: [Color(red: 0.85, green: 0, blue: 1), Color(red: 1, green: 0, blue: 0.2)],
                                       startPoint: .leading, endPoint: .trailing),
                        style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                .opacity(fade)
        }
    }
}

/// One long serpentine path laid out for the full phone screen: email underline (left to right), a smooth
/// U-turn down the right side, password underline (right to left), a U-turn down the left side straight into
/// the Submit capsule, then once around it. Trimming it makes the snake.
private struct SnakePath: Shape {
    let x0, x1, y1, y2: Double                 // underlines: email at y1, password at y2
    let r = 22.0                               // right U-turn radius (x1 + r = 32 pt from the edge)
    let bx0, bx1, by0: Double, rad = 38.0      // Submit capsule (76 pt tall)

    init(size: CGSize) {
        x0 = 32; x1 = size.width - 54          // full width minus 32 pt margins (room for the right U-turn)
        y1 = size.height * 0.24 + 74           // Email label at 24% of the height
        y2 = size.height * 0.42 + 74           // Password label at 42%
        bx0 = 32; bx1 = size.width - 32
        by0 = size.height * 0.68 - 38          // Submit centred at 68%
    }

    var rl: Double { (by0 - y2) / 2 }          // left U-turn radius (password line -> capsule top)
    var a: Double { x1 - x0 }                  // email underline
    var b: Double { .pi * r + (y2 - y1 - 2 * r) }   // connector on the right
    var cStart: Double { a + b }
    var cEnd: Double { cStart + a }            // password underline
    var d: Double { .pi * rl + (bx0 + rad - x0) }   // connector into the button
    var dStart: Double { cEnd + d }
    var total: Double { dStart + 2 * (bx1 - bx0 - 2 * rad) + 2 * .pi * rad }

    func path(in rect: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: x0, y: y1))
        p.addLine(to: CGPoint(x: x1, y: y1))
        // right U-turn: arc, short vertical, arc
        p.addArc(center: CGPoint(x: x1, y: y1 + r), radius: r, startAngle: .degrees(-90), endAngle: .degrees(0), clockwise: false)
        p.addLine(to: CGPoint(x: x1 + r, y: y2 - r))
        p.addArc(center: CGPoint(x: x1, y: y2 - r), radius: r, startAngle: .degrees(0), endAngle: .degrees(90), clockwise: false)
        p.addLine(to: CGPoint(x: x0, y: y2))
        // left U-turn down to the capsule's top edge
        p.addArc(center: CGPoint(x: x0, y: y2 + rl), radius: rl, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: true)
        p.addLine(to: CGPoint(x: bx0 + rad, y: by0))
        // capsule, clockwise from its top-left, in one continuous stroke
        p.addLine(to: CGPoint(x: bx1 - rad, y: by0))
        p.addArc(center: CGPoint(x: bx1 - rad, y: by0 + rad), radius: rad, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: false)
        p.addLine(to: CGPoint(x: bx0 + rad, y: by0 + 2 * rad))
        p.addArc(center: CGPoint(x: bx0 + rad, y: by0 + rad), radius: rad, startAngle: .degrees(90), endAngle: .degrees(270), clockwise: false)
        return p
    }
}
