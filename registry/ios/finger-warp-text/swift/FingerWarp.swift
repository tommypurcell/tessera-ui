import SwiftUI

/// "Hello, world!" text that bends and smears with colour fringes under your finger, following drag velocity
/// (Metal layerEffect in FingerWarp.metal). Untouched, a fake finger drags a figure-8 forever. Based on Dan Kuntz's post.
struct FingerWarp: View {
    @State private var loc = CGPoint(x: 200, y: 400)   // last real touch
    @State private var vel = CGVector.zero             // velocity at the last touch event, already scaled for the shader
    @State private var lastEvent = Date.distantPast    // when the last touch event happened
    @State private var touching = false

    private let period = 4.5   // seconds for one autoplay figure-8
    private let scale = 0.3    // drag points/second -> shader velocity
    private let maxSpeed = 300.0

    var body: some View {
        GeometryReader { geo in
            TimelineView(.animation) { ctx in
                let s = state(ctx.date, geo.size)
                ZStack {
                    wall(geo.size)
                        .layerEffect(ShaderLibrary.fingerWarp(.float2(s.loc), .float2(s.vel)),
                                     maxSampleOffset: CGSize(width: 140, height: 140))
                    if s.auto { FingerDot(pressed: true).position(s.loc) }
                }
            }
        }
        .background(Color.black)
        .ignoresSafeArea()
        .gesture(DragGesture(minimumDistance: 0).onChanged { g in
            touching = true
            loc = g.location
            lastEvent = Date()
            let v = CGVector(dx: g.velocity.width * scale, dy: g.velocity.height * scale)
            let len = hypot(v.dx, v.dy), k = len > maxSpeed ? maxSpeed / len : 1
            vel = CGVector(dx: v.dx * k, dy: v.dy * k)
        }.onEnded { _ in
            touching = false
            lastEvent = Date()
        })
    }

    /// Where the warp is centred, how fast the finger moves, and whether the fake finger is driving it.
    private func state(_ date: Date, _ size: CGSize) -> (loc: CGPoint, vel: CGVector, auto: Bool) {
        let idle = date.timeIntervalSince(lastEvent)
        if touching || idle < 1.5 {
            // a held finger that stops moving stops smearing: fade the last velocity out
            let f = exp(-idle * 10)
            return (loc, CGVector(dx: vel.dx * f, dy: vel.dy * f), false)
        }
        // figure-8 in reel time (half-speed aware); velocity is its derivative in real points/second
        let t = date.timeIntervalSinceReferenceDate / Reel.slow
        let w = 2 * Double.pi / period
        let a = size.width * 0.3, b = size.height * 0.17
        let p = CGPoint(x: size.width / 2 + a * sin(w * t), y: size.height * 0.45 + b * sin(2 * w * t + 0.5))
        let fade = min(1, (idle - 1.5) / 0.5)   // ease in after the user lets go
        var v = CGVector(dx: a * w * cos(w * t) * scale * fade, dy: 2 * b * w * cos(2 * w * t + 0.5) * scale * fade)
        let len = hypot(v.dx, v.dy)
        if len > maxSpeed { v = CGVector(dx: v.dx * maxSpeed / len, dy: v.dy * maxSpeed / len) }
        return (p, v, true)
    }

    /// The thing being warped: rows of bold pink-white "Hello, world!" on black.
    private func wall(_ size: CGSize) -> some View {
        Text(String(repeating: "Hello, world! ", count: 260))
            .font(.system(size: 30, weight: .heavy))
            .lineSpacing(-4)
            .foregroundStyle(Color(red: 0.95, green: 0.86, blue: 0.96))
            .padding(.horizontal, 20)
            .padding(.top, 70)
            .frame(width: size.width, height: size.height, alignment: .topLeading)
            .clipped()
            .background(Color.black)
    }
}

#Preview { FingerWarp() }
