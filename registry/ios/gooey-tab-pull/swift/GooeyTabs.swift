import SwiftUI

/// Browser tab you pull off its page like goo: a thick neck stretches and thins, tears, and the tab springs back with a wobble.
/// A fake finger pulls it up, lets go, then drags it sideways to swap with the 2nd tab; touch and drag takes over.
/// SwiftUI take on @k_grajeda's Framer Motion gooey tab.
struct GooeyTabs: View {
    @State private var touch: CGSize?                              // live drag: width = sideways, height = pull up
    @State private var released: (at: Double, from: CGSize)?       // where a drag let go, for the spring-back

    private let tabW: CGFloat = 160, tabH: CGFloat = 56, gap: CGFloat = 4
    private let left: CGFloat = 16, y0: CGFloat = 400              // y0 = top edge of the page card
    private let tear: CGFloat = 120, fillet: CGFloat = 20

    var body: some View {
        TimelineView(.animation) { ctx in
            let t = ctx.date.timeIntervalSinceReferenceDate / Reel.slow
            let p = pose(t)
            scene(dx: p.dx, dy: p.dy, finger: p.finger)
        }
        .background(Color(red: 0.11, green: 0.11, blue: 0.12).ignoresSafeArea())
    }

    // MARK: motion

    /// Active tab offset: dx sideways, dy pulled up, plus how visible the fake finger is.
    private func pose(_ t: Double) -> (dx: CGFloat, dy: CGFloat, finger: Double) {
        if let c = touch { return (c.width, c.height, 1) }
        if let r = released, t - r.at < 1.8 {
            let s = spring(r.from, t - r.at)
            return (s.width, s.height, 0)
        }
        let s = tabW + gap
        let u = t.truncatingRemainder(dividingBy: 5.6)
        func ramp(_ x: Double) -> Double { min(1, max(0, x)) }
        switch u {
        case ..<0.3: return (0, 0, ramp((u - 0.1) / 0.2))
        case ..<1.0: return (0, 160 * CGFloat(Reel.flick((u - 0.3) / 0.7)), 1)          // pull up, neck tears at 120
        case ..<1.25: return (0, 160, 1)
        case ..<2.5:                                                                        // let go: wobble back
            let q = spring(CGSize(width: 0, height: 160), u - 1.25)
            return (0, q.height, 1 - ramp((u - 1.25) / 0.1))
        case ..<2.7: return (0, 0, 0)
        case ..<2.9: return (0, 0, ramp((u - 2.7) / 0.2))
        case ..<3.6: return (s * CGFloat(Reel.smoothstep((u - 2.9) / 0.7)), 0, 1)           // drag right: swap
        case ..<4.0: return (s, 0, 1)
        case ..<4.7: return (s * CGFloat(1 - Reel.smoothstep((u - 4.0) / 0.7)), 0, 1)       // drag back
        default: return (0, 0, 1 - ramp((u - 4.7) / 0.15))
        }
    }

    /// Damped spring from `from` back to rest: overshoots and wobbles.
    private func spring(_ from: CGSize, _ u: Double) -> CGSize {
        let e = CGFloat(exp(-5 * u) * cos(11 * u))
        return CGSize(width: max(0, from.width * e), height: from.height * e)
    }

    // MARK: drawing

    private func scene(dx: CGFloat, dy: CGFloat, finger: Double) -> some View {
        let lift = max(dy, 0)
        let thin = max(0, 1 - lift / tear)                        // 1 = docked, 0 = torn off
        let near = min(1, thin * 3)                               // fillets shrink just before the tear
        let tl = 20 * min(1, max(dx / 30, lift / 40))             // page corner rounds once the tab leaves
        let fl = fillet * min(1, dx / 20) * near, fr = fillet * near
        let br = 20 * (1 - thin)                                  // tab's bottom corners round when free
        let s = tabW + gap
        let xA = left + dx, yA = y0 - tabH - dy
        let xB = left + s - s * min(1, max(0, dx / s))
        let hb = tabW / 2 - br
        return ZStack(alignment: .topLeading) {
            UnevenRoundedRectangle(topLeadingRadius: tl, topTrailingRadius: 20, style: .continuous)
                .fill(Color(white: 0.99))
                .overlay(alignment: .top) { PageContent().padding(.top, 36) }
                .frame(width: 370, height: 700)
                .offset(x: left, y: y0)
            UnevenRoundedRectangle(topLeadingRadius: 20, topTrailingRadius: 20, style: .continuous)
                .fill(.white.opacity(0.1))
                .overlay { TabLabel(title: "Inbox", icon: "tray.fill", tint: .orange, active: false) }
                .frame(width: tabW, height: tabH)
                .offset(x: xB, y: y0 - tabH)
            Image(systemName: "plus").font(.system(size: 24, weight: .medium)).foregroundStyle(.white.opacity(0.6))
                .frame(width: 36, height: tabH).offset(x: left + 2 * s + 6, y: y0 - tabH)
            if thin > 0 {
                Neck(cx: xA + tabW / 2, y0: y0, d: lift, hb: hb, ph: max(2, hb * pow(thin, 1.5)), fl: fl, fr: fr)
                    .fill(Color(white: 0.99))
            }
            UnevenRoundedRectangle(topLeadingRadius: 20, bottomLeadingRadius: br, bottomTrailingRadius: br, topTrailingRadius: 20, style: .continuous)
                .fill(Color(white: 0.99))
                .shadow(color: .black.opacity(0.35 * (1 - thin)), radius: 12, y: 6)
                .overlay { TabLabel(title: "Home", icon: "circle.hexagongrid.fill", tint: .green, active: true) }
                .frame(width: tabW, height: tabH)
                .contentShape(Rectangle())
                .offset(x: xA, y: yA)
                .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .global)
                    .onChanged {
                        released = nil
                        touch = CGSize(width: min(max(0, $0.translation.width), s + 20),
                                       height: min(max(-30, -$0.translation.height), 220))
                    }
                    .onEnded { _ in
                        if let c = touch { released = (Date().timeIntervalSinceReferenceDate / Reel.slow, c) }
                        touch = nil
                    })
            if touch == nil && released == nil {
                FingerDot(pressed: true).opacity(finger)
                    .position(x: xA + tabW * 0.55, y: yA + tabH / 2)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// The gooey neck between page edge and tab: an hourglass that thins as `d` grows, with concave fillets at the page.
private struct Neck: Shape {
    let cx: CGFloat, y0: CGFloat, d: CGFloat, hb: CGFloat, ph: CGFloat, fl: CGFloat, fr: CGFloat

    func path(in r: CGRect) -> Path {
        let hmax = d + max(fl, fr) + 1, n = 48
        func half(_ h: CGFloat) -> CGFloat {
            guard h < d else { return hb }
            let k = 2 * h / d - 1
            return ph + (hb - ph) * k * k
        }
        func off(_ h: CGFloat, _ f: CGFloat) -> CGFloat {   // circular concave fillet, f wide at the page, 0 at height f
            guard f > 0.5, h < f else { return 0 }
            return f - sqrt(max(0, f * f - (f - h) * (f - h)))
        }
        let hs = (0...n).map { hmax * CGFloat($0) / CGFloat(n) }
        var p = Path()
        p.move(to: CGPoint(x: cx - half(0) - off(0, fl), y: y0))
        for h in hs { p.addLine(to: CGPoint(x: cx - half(h) - off(h, fl), y: y0 - h)) }
        for h in hs.reversed() { p.addLine(to: CGPoint(x: cx + half(h) + off(h, fr), y: y0 - h)) }
        p.closeSubpath()
        return p
    }
}

/// Tab label row: icon, title, close button.
private struct TabLabel: View {
    let title: String, icon: String, tint: Color, active: Bool

    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: icon).font(.system(size: 24)).foregroundStyle(tint)
            Text(title).font(.system(size: 20, weight: .semibold)).lineLimit(1)
                .foregroundStyle(active ? Color(white: 0.1) : .white.opacity(0.75))
            Spacer(minLength: 0)
            Image(systemName: "xmark").font(.system(size: 14, weight: .semibold))
                .foregroundStyle(active ? Color(white: 0.45) : .white.opacity(0.5))
        }
        .padding(.horizontal, 14)
    }
}

/// Placeholder page: a heading, a hero card and a few skeleton rows.
private struct PageContent: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            Capsule().fill(Color(white: 0.85)).frame(width: 180, height: 22)
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(LinearGradient(colors: [.green.opacity(0.35), .teal.opacity(0.25)], startPoint: .topLeading, endPoint: .bottomTrailing))
                .frame(height: 120)
            ForEach(0..<3, id: \.self) { i in
                HStack(spacing: 14) {
                    Circle().fill(Color(white: 0.88)).frame(width: 48, height: 48)
                    VStack(alignment: .leading, spacing: 9) {
                        Capsule().fill(Color(white: 0.85)).frame(height: 12)
                        Capsule().fill(Color(white: 0.92)).frame(width: 120 + CGFloat(i) * 25, height: 12)
                    }
                }
            }
        }
        .padding(.horizontal, 22)
    }
}

#Preview { GooeyTabs() }
