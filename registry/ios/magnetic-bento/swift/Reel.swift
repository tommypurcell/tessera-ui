import SwiftUI

/// Reel recording switches (launch args): "-slow 2" runs every animation at half speed so the
/// recording can be sped back up to smooth 60 fps; "-reel 1" makes scroll demos scroll themselves in a loop.
enum Reel {
    static let slow: Double = max(1, UserDefaults.standard.double(forKey: "slow"))
    static let on = UserDefaults.standard.bool(forKey: "reel")
}

extension Animation {
    /// This animation slowed down by `Reel.slow`.
    var reel: Animation { speed(1 / Reel.slow) }
}

/// The fake finger used in autoplay demos: a 40 pt translucent touch circle, like iOS screen-recording touches.
/// (Never a mouse cursor: these run on an iPhone.)
struct FingerDot: View {
    var pressed = false

    var body: some View {
        Circle().fill(.white.opacity(0.55))
            .overlay(Circle().strokeBorder(.black.opacity(0.18), lineWidth: 1))
            .frame(width: 40, height: 40)
            .shadow(color: .black.opacity(0.25), radius: 6, y: 2)
            .scaleEffect(pressed ? 0.82 : 1)
            .allowsHitTesting(false)
    }
}

extension Reel {
    /// Smooth back-and-forth 0 -> 1 -> 0 over `period` seconds (half-speed aware), for self-scrolling reel demos.
    static func pingPong(_ date: Date, period: Double) -> Double {
        let u = (date.timeIntervalSinceReferenceDate / slow).truncatingRemainder(dividingBy: period) / period
        return 0.5 - 0.5 * cos(2 * .pi * u)
    }
}

extension Reel {
    /// Hold-then-glide through `stops` (e.g. card indexes), looping; smoothstep easing on each move.
    static func steps(_ date: Date, stops: [Double], move: Double, hold: Double, ease: (Double) -> Double = smoothstep) -> Double {
        let (i, u) = stepPhase(date, count: stops.count, move: move, hold: hold)
        let from = stops[(i + stops.count - 1) % stops.count], to = stops[i]
        guard u > hold else { return from }
        return from + (to - from) * ease((u - hold) / move)
    }

    /// Which step of a `steps` loop we are in, and the time `u` since that step began (hold first, then move).
    static func stepPhase(_ date: Date, count: Int, move: Double, hold: Double) -> (i: Int, u: Double) {
        let seg = move + hold
        let t = (date.timeIntervalSinceReferenceDate / slow).truncatingRemainder(dividingBy: seg * Double(count))
        let i = Int(t / seg)
        return (i, t - Double(i) * seg)
    }

    static func smoothstep(_ x: Double) -> Double { x * x * (3 - 2 * x) }

    /// A finger flick: leaves fast, decelerates to a 3% overshoot at 55% of the move, then eases back
    /// and comes to rest with zero speed exactly at x = 1 (so nothing is cut off while still moving).
    static func flick(_ x: Double) -> Double {
        let p = 0.55, peak = 1.03, ramp = 0.15   // the finger speeds up over the first ~3 frames, never jumps
        if x < p {
            let u = x / p
            let h = (u < ramp ? u * u / (2 * ramp) : u - ramp / 2) / (1 - ramp / 2)
            return peak * (1 - pow(1 - h, 3))
        }
        let u = (x - p) / (1 - p)
        return peak + (1 - peak) * u * u * (3 - 2 * u)
    }
}

extension Reel {
    /// Back-and-forth 0 -> 1 -> 0 over `period` at constant speed, easing only for `ramp` seconds at each turn.
    /// Exactly periodic, so a loop cut at any multiple of `period` is seamless.
    static func glide(_ date: Date, period: Double, ramp: Double = 0.3) -> Double {
        let h = period / 2
        var u = (date.timeIntervalSinceReferenceDate / slow).truncatingRemainder(dividingBy: period)
        let back = u >= h
        if back { u -= h }
        let v = 1 / (h - ramp)   // top speed so the distance is exactly 1
        let p: Double
        if u < ramp { p = v * u * u / (2 * ramp) }
        else if u < h - ramp { p = v * (ramp / 2 + u - ramp) }
        else { p = 1 - v * (h - u) * (h - u) / (2 * ramp) }
        return back ? 1 - p : p
    }
}

extension Reel {
    /// One leg of a reel schedule: rest `hold` seconds, then move to `to` in `move` seconds.
    struct Leg { let to: Double, move: Double, hold: Double }

    /// Where a looping schedule of legs is now: the value, the current leg and the time `u` into it (hold first, then move).
    /// The loop starts from the last leg's `to`, so it is seamless.
    static func schedule(_ date: Date, _ legs: [Leg], ease: (Double) -> Double = flick) -> (value: Double, leg: Int, u: Double) {
        let total = legs.reduce(0) { $0 + $1.move + $1.hold }
        var u = (date.timeIntervalSinceReferenceDate / slow).truncatingRemainder(dividingBy: total)
        for (i, leg) in legs.enumerated() {
            let from = legs[(i + legs.count - 1) % legs.count].to
            if u < leg.hold + leg.move {
                let value = u <= leg.hold ? from : from + (leg.to - from) * ease((u - leg.hold) / leg.move)
                return (value, i, u)
            }
            u -= leg.hold + leg.move
        }
        return (legs.last!.to, legs.count - 1, 0)
    }
}
