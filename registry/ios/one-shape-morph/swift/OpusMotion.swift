import SwiftUI

/// One shape that never cuts: black "Generate" button -> loader -> music player (scrub) -> volume slider (stretches past max)
/// -> toggle -> Day/Week/Month tabs -> chart card with tooltip -> command palette (type, enter) -> toast -> button again.
/// A finger taps and drags every change; old contents fade out before the shape morphs. Loops every ~14 s.
/// SwiftUI take on @twoclipping's Opus-made motion-design video.
struct OpusMotion: View {
    private enum Stage: Int { case button, loader, player, volume, toggle, tabs, chart, palette, toast }

    @State private var stage = Stage.button
    @State private var shown = true   // contents fade out before the shape morphs, and back in after
    @State private var sub = 0                     // in-stage progress, advanced by the script
    @State private var pointer = CGSize(width: 30, height: 20)
    @State private var press = false
    @State private var touching = false     // the finger only shows while it touches the screen

    private var size: CGSize {
        switch stage {
        case .button: CGSize(width: 260, height: 76)
        case .loader: CGSize(width: 62, height: 54)
        case .player: CGSize(width: 340, height: 470)   // portrait card: art on top, controls below
        case .volume: CGSize(width: sub >= 2 ? 262 : 230, height: 50)
        case .toggle: CGSize(width: 130, height: 72)
        case .tabs: CGSize(width: 270, height: 56)   // room under the labels for the finger
        case .chart: CGSize(width: 340, height: 400)
        case .palette: CGSize(width: 340, height: 300)
        case .toast: CGSize(width: 340, height: 110)
        }
    }
    private var radius: CGFloat {
        switch stage {
        case .button, .loader, .volume, .toggle, .tabs: size.height / 2
        case .player: 28
        case .chart, .palette: 22
        case .toast: 18
        }
    }
    private var fill: Color {
        switch stage {
        case .toggle: Color(white: 0.8)
        case .tabs, .chart, .palette: .white
        case .toast: Color(white: 0.5)
        default: .black
        }
    }

    var body: some View {
        ZStack {
            Color(red: 0.925, green: 0.925, blue: 0.91).ignoresSafeArea()
            GeometryReader { geo in
                MorphShape(w: size.width, h: size.height, radius: radius, maxZoom: stage == .loader ? 1.3 : 3,
                           screenW: geo.size.width, fill: fill) {
                    // laid out at this state's final size (no stretching mid-morph); the morphing shape clips it
                    content(stage)
                        .id(stage).transition(.identity)   // the old state's view is removed at once: no fading ghost
                        .frame(width: size.width, height: size.height)
                        .animation(nil, value: stage)
                        .opacity(shown ? 1 : 0)
                        .blur(radius: shown ? 0 : 6)
                } finger: {
                    FingerDot(pressed: press).opacity(touching ? 1 : 0).offset(pointer)
                }
                .frame(width: geo.size.width, height: geo.size.height)
            }
        }
        .task { await script() }
    }

    // MARK: contents

    @ViewBuilder private func content(_ s: Stage) -> some View {
        switch s {
        case .button:
            Text("Generate").font(.system(size: 24, weight: .medium)).foregroundStyle(.white)
        case .loader:
            Image(systemName: "checkmark").font(.system(size: 18, weight: .bold)).foregroundStyle(.white.opacity(0.7))
        case .player: player
        case .volume: volume
        case .toggle:
            Circle().fill(.white).frame(width: 60, height: 60).shadow(color: .black.opacity(0.15), radius: 3, y: 2)
                .frame(maxWidth: .infinity, alignment: sub >= 1 ? .trailing : .leading).padding(.horizontal, 6)
        case .tabs: tabs(selected: sub >= 2 ? 2 : sub >= 1 ? 1 : 0).padding(.horizontal, 6)
        case .chart: chart
        case .palette: palette
        case .toast:
            Text("Every frame is code").font(.system(size: 20, weight: .medium)).foregroundStyle(.white)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading).padding(20)
        }
    }

    private var player: some View {
        let progress = sub >= 1 ? 0.7 : 0.6   // knob sits right of the title, so the finger never covers text
        return VStack(alignment: .leading, spacing: 12) {
            RoundedRectangle(cornerRadius: 18)
                .fill(LinearGradient(colors: [.orange, .pink, .purple], startPoint: .topLeading, endPoint: .bottomTrailing))
                .frame(width: 300, height: 300)
            VStack(alignment: .leading, spacing: 2) {
                Text("motion study 02").font(.system(size: 20, weight: .semibold))
                Text("made in code").font(.system(size: 14)).foregroundStyle(.white.opacity(0.55))
            }
            VStack(spacing: 4) {
                GeometryReader { g in
                    ZStack(alignment: .leading) {
                        Capsule().fill(.white.opacity(0.25)).frame(height: 4)
                        Capsule().fill(.white).frame(width: g.size.width * progress, height: 4)
                        Circle().fill(.white).frame(width: 12, height: 12).offset(x: g.size.width * progress - 6)
                            .opacity(sub >= 1 ? 1 : 0)
                    }.frame(maxHeight: .infinity)
                }.frame(height: 14)
                HStack {
                    Text(sub >= 1 ? "0:52" : "0:48"); Spacer(); Text(sub >= 1 ? "-2:07" : "-2:11")
                }.font(.system(size: 12, design: .monospaced)).foregroundStyle(.white.opacity(0.5))
            }
            HStack(spacing: 50) {
                Image(systemName: "backward.fill"); Image(systemName: "pause.fill").font(.system(size: 28)); Image(systemName: "forward.fill")
            }.font(.system(size: 22)).frame(maxWidth: .infinity)
        }
        .foregroundStyle(.white)
        .padding(20)
    }

    private var volume: some View {
        HStack(spacing: 14) {
            Image(systemName: "speaker.wave.2.fill").font(.system(size: 17)).foregroundStyle(.white)
            Capsule().fill(.white.opacity(0.25)).frame(height: 8)
                .overlay(alignment: .leading) {
                    GeometryReader { g in Capsule().fill(.white).frame(width: g.size.width * (sub >= 1 ? 1 : 0.4), height: 8) }
                }
        }
        .padding(.horizontal, 22)
    }

    private func tabs(selected: Int) -> some View {
        let names = ["Day", "Week", "Month"]
        return ZStack {
            HStack(spacing: 0) {
                ForEach(0..<3, id: \.self) { i in
                    Color.clear.frame(maxWidth: .infinity)
                }
            }
            GeometryReader { g in
                let w = g.size.width / 3
                Capsule().fill(.black).frame(width: w, height: 38).offset(x: w * CGFloat(selected), y: 0)
                    .frame(maxHeight: .infinity)
                HStack(spacing: 0) {
                    ForEach(0..<3, id: \.self) { i in
                        Text(names[i]).font(.system(size: 15, weight: .medium))
                            .foregroundStyle(i == selected ? .white : .black.opacity(0.45))
                            .frame(width: w).frame(maxHeight: .infinity)
                    }
                }
            }
        }
        .animation(.spring(duration: 0.45, bounce: 0.12).reel, value: selected)
    }

    private var chart: some View {
        let month = sub < 2
        return VStack(alignment: .leading, spacing: 4) {
            tabs(selected: month ? 2 : 1).frame(width: 220, height: 44).frame(maxWidth: .infinity)
            Text(month ? "84,320" : "59,288").font(.system(size: 44, weight: .bold)).foregroundStyle(.black).contentTransition(.numericText())
                .padding(.top, 24)   // room for the finger under the tabs
            Text("total views").font(.system(size: 14)).foregroundStyle(.black.opacity(0.5))
            ZStack {
                ChartLine(t: month ? 0 : 1).fill(LinearGradient(colors: [.black.opacity(0.08), .clear], startPoint: .top, endPoint: .bottom))
                ChartLine(t: month ? 0 : 1, closed: false).stroke(.black, style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                if sub == 1 {
                    VStack(spacing: 0) {
                        Text("62,410").font(.system(size: 12, weight: .semibold)).foregroundStyle(.white)
                            .padding(.horizontal, 6).padding(.vertical, 3).background(.black, in: RoundedRectangle(cornerRadius: 5))
                        Rectangle().fill(.black.opacity(0.2)).frame(width: 1)
                    }
                    .offset(x: pointer.width, y: -20)   // the tooltip follows the finger along the line
                }
            }
            .frame(height: 200).padding(.top, 12)
            .animation(.spring(duration: 0.6, bounce: 0.05).reel, value: month)
        }
        .padding(18)
    }

    private var palette: some View {
        return VStack(spacing: 0) {
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").font(.system(size: 16))
                Text("Search").font(.system(size: 19)).foregroundStyle(.black.opacity(0.3))
                Spacer()
            }
            .foregroundStyle(.black).padding(16)
            Divider()
            VStack(spacing: 6) {
                row("tablecells", "Frame rate · 60fps", highlighted: sub >= 1)
                row("chevron.left.forwardslash.chevron.right", "Every frame is code", highlighted: false)
                row("waveform.path", "Spring · 0.6 s", highlighted: false)
                row("play.circle", "motion study 02", highlighted: false)
            }
            .padding(10)
            Spacer(minLength: 0)
        }
    }

    private func row(_ icon: String, _ text: String, highlighted: Bool) -> some View {
        HStack(spacing: 10) {
            Image(systemName: icon).font(.system(size: 13)).frame(width: 26, height: 26)
                .background(.black.opacity(0.06), in: RoundedRectangle(cornerRadius: 5))
            Text(text).font(.system(size: 16)).foregroundStyle(.black)
            Spacer()
        }
        .padding(.horizontal, 8).frame(height: 44)
        .background(highlighted ? Color.black.opacity(0.06) : .clear, in: RoundedRectangle(cornerRadius: 8))
    }

    // MARK: script (~14 s)

    private func go(_ s: Stage, _ ms: Int, pointer p: CGSize? = nil) async {
        // 1. finger lifts and the old contents fade out completely (0.15 s) ...
        withAnimation(.easeOut(duration: 0.15).reel) { touching = false; shown = false }
        try? await Task.sleep(for: .milliseconds(150) * Reel.slow)
        // 2. ... then the shape morphs, and the new contents fade in once it is mostly there
        withAnimation(.spring(duration: 0.6, bounce: 0.08).reel) { stage = s; sub = 0; if let p { pointer = p } }
        withAnimation(.easeOut(duration: 0.25).delay(0.25).reel) { shown = true }
        try? await Task.sleep(for: .milliseconds(ms) * Reel.slow)
    }
    /// Finger touches down where it is, then drags to `p` while the state changes.
    private func step(_ n: Int, _ ms: Int, pointer p: CGSize, touch: Bool = true) async {
        if touch && !touching {
            withAnimation(.easeOut(duration: 0.12).reel) { touching = true }
            try? await Task.sleep(for: .milliseconds(150) * Reel.slow)
        }
        if !touch { withAnimation(.easeOut(duration: 0.15).reel) { touching = false } }
        withAnimation(.spring(duration: 0.6, bounce: 0.1).reel) { sub = n; pointer = p }
        try? await Task.sleep(for: .milliseconds(ms) * Reel.slow)
    }
    private func click() async {
        withAnimation(.easeOut(duration: 0.12).reel) { touching = true }
        try? await Task.sleep(for: .milliseconds(150) * Reel.slow)
        withAnimation(.easeOut(duration: 0.08).reel) { press = true }
        try? await Task.sleep(for: .milliseconds(100) * Reel.slow)
        withAnimation(.easeOut(duration: 0.1).reel) { press = false }
        try? await Task.sleep(for: .milliseconds(120) * Reel.slow)
        withAnimation(.easeOut(duration: 0.15).reel) { touching = false }
    }

    // Finger positions are in the shape's own points (0,0 = centre) and always on empty padding, never on text.
    private func script() async {
        while !Task.isCancelled {
            await go(.button, 800, pointer: CGSize(width: 80, height: 24))       // right of "Generate"
            await click()
            await go(.loader, 700, pointer: CGSize(width: 80, height: 24))
            await go(.player, 400, pointer: CGSize(width: 30, height: 155))      // on the scrub knob, right of the title
            await step(1, 650, pointer: CGSize(width: 60, height: 155))          // scrub
            await go(.volume, 500, pointer: CGSize(width: 0, height: 8))
            await step(1, 600, pointer: CGSize(width: 93, height: 8))            // drag to max
            await step(2, 500, pointer: CGSize(width: 120, height: 8))           // stretches past max
            await go(.toggle, 600, pointer: CGSize(width: 35, height: 0))        // empty side of the track
            await click()
            await step(1, 700, pointer: CGSize(width: 35, height: 0), touch: false)   // knob slides over after the tap
            await go(.tabs, 500, pointer: CGSize(width: -86, height: 26))        // under "Day"
            await step(1, 600, pointer: CGSize(width: 0, height: 26))            // drag under "Week"
            await go(.chart, 400, pointer: CGSize(width: -90, height: 60))
            await step(1, 0, pointer: CGSize(width: -90, height: 60))            // finger touches the plot: tooltip appears
            withAnimation(.easeInOut(duration: 0.9).reel) { pointer = CGSize(width: 90, height: 60) }   // and drags along the line
            try? await Task.sleep(for: .milliseconds(900) * Reel.slow)
            await step(1, 0, pointer: CGSize(width: 0, height: -129), touch: false)   // lift, move under the Week tab
            try? await Task.sleep(for: .milliseconds(150) * Reel.slow)
            await click()
            await step(2, 700, pointer: CGSize(width: 0, height: -129), touch: false)  // switch to Week
            await go(.palette, 500, pointer: CGSize(width: 130, height: -62))    // empty right end of the top row
            await click()
            await step(1, 500, pointer: CGSize(width: 130, height: -62), touch: false)
            await go(.toast, 550, pointer: CGSize(width: 130, height: -62))
        }
    }
}

/// The one shape. Its size, corner and zoom are interpolated together every frame, so the zoom is always
/// computed from the shape's current size: it can never grow past 90% of the screen width mid-morph.
private struct MorphShape<Content: View, Finger: View>: View, Animatable {
    var w: Double, h: Double, radius: Double, maxZoom: Double
    let screenW: Double, fill: Color
    @ViewBuilder let content: Content
    @ViewBuilder let finger: Finger

    var animatableData: AnimatablePair<AnimatablePair<Double, Double>, AnimatablePair<Double, Double>> {
        get { AnimatablePair(AnimatablePair(w, h), AnimatablePair(radius, maxZoom)) }
        set { w = newValue.first.first; h = newValue.first.second; radius = newValue.second.first; maxZoom = newValue.second.second }
    }

    var body: some View {
        let zoom = min(maxZoom, 0.9 * screenW / w)
        ZStack {
            RoundedRectangle(cornerRadius: radius, style: .continuous).fill(fill)
                .shadow(color: .black.opacity(0.14), radius: 18, y: 10)
            content
                .frame(width: w, height: h)
                .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
            finger.scaleEffect(1 / zoom)   // finger stays 40 pt whatever the zoom
        }
        .frame(width: w, height: h)
        .scaleEffect(zoom)
    }
}

private struct ChartLine: Shape {
    static let month: [Double] = [0.2, 0.28, 0.22, 0.35, 0.38, 0.3, 0.45, 0.5, 0.62, 0.7, 0.85]
    static let week: [Double] = [0.1, 0.12, 0.2, 0.25, 0.3, 0.33, 0.4, 0.45, 0.5, 0.6, 0.7]
    var t: Double              // 0 = Month, 1 = Week; animatable, so every point glides to its new height
    var closed = true
    var animatableData: Double { get { t } set { t = newValue } }
    private var points: [Double] { zip(Self.month, Self.week).map { $0 + ($1 - $0) * t } }

    func path(in r: CGRect) -> Path {
        var p = Path()
        for (i, v) in points.enumerated() {
            let pt = CGPoint(x: r.width * Double(i) / Double(points.count - 1), y: r.height * (1 - v))
            i == 0 ? p.move(to: pt) : p.addLine(to: pt)
        }
        if closed { p.addLine(to: CGPoint(x: r.width, y: r.height)); p.addLine(to: CGPoint(x: 0, y: r.height)); p.closeSubpath() }
        return p
    }
}

#Preview { OpusMotion() }
