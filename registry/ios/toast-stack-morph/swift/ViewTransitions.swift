import SwiftUI

/// Toast stack that morphs between a collapsed pile and an expanded list. A fake pointer clicks the buttons by itself.
/// SwiftUI take on @devongovett's CSS View Transitions toast demo (also covers the @argyleink and @chriscoyier posts). iOS 17+.
struct ViewTransitions: View {
    @State private var toasts: [VTToast] = []
    @State private var expanded = false
    @State private var nextID = 0
    @State private var rects: [String: CGRect] = [:]
    @State private var pointer = CGPoint(x: 200, y: 520)
    @State private var press = false

    var body: some View {
        ZStack {
            Color(white: 0.065).ignoresSafeArea()
            // One column: the toast stack always sits 16 pt above the buttons, so they can never overlap
            VStack(spacing: 16) {
                Spacer(minLength: 70)   // the expanded list stays clear of the clock and Dynamic Island
                stack
                VStack(spacing: 8) {
                    HStack(spacing: 8) { button(.neutral); button(.positive); button(.negative) }
                    HStack(spacing: 8) { button(.info); button(.long) }
                }
                .opacity(expanded ? 0.35 : 1)
            }
            .padding(.bottom, 40)

            FingerDot(pressed: press).position(pointer)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)   // never grow past the screen (that pushed the app up)
        .coordinateSpace(name: "vt")
        .onPreferenceChange(VTRectKey.self) { rects = $0 }
        .task { await autoplay() }
    }

    // MARK: toast stack

    private var stack: some View {
        VStack(spacing: 10) {
            HStack(spacing: 8) {   // one row only: it stays put and its labels change, it is never re-inserted
                pill("Clear all", id: "clear") { withAnimation(spring.reel) { toasts = []; expanded = false } }
                pill(expanded ? "Collapse" : "Show all (\(toasts.count))", id: "toggle") { withAnimation(spring.reel) { expanded.toggle() } }
            }
            .frame(height: 24)
            .opacity(toasts.isEmpty ? 0 : 1)
            .zIndex(1)   // toasts moving during a transition never cover this row
            ZStack(alignment: .bottom) {
                ForEach(Array(toasts.enumerated()), id: \.element.id) { i, t in
                    let depth = toasts.count - 1 - i
                    let front = toasts.last?.height ?? 52
                    VTToastView(toast: t, onClose: { remove(t.id) })
                        .frame(width: 310)
                        // collapsed: toasts behind the front one are cut to its height, so a tall one never sticks out
                        .frame(height: expanded || depth == 0 ? t.height : min(t.height, front), alignment: .top)
                        .clipShape(RoundedRectangle(cornerRadius: 6))
                        .offset(y: offset(i))
                        .scaleEffect(expanded ? 1 : max(0.8, 1 - 0.06 * Double(depth)), anchor: .bottom)
                        .opacity(expanded || depth < 3 ? 1 : 0)
                        .zIndex(Double(i))
                        .transition(.scale(scale: 0.85, anchor: .bottom).combined(with: .opacity))   // grows in place, never crosses the buttons
                }
            }
            .frame(width: 370, height: expanded ? totalHeight : (toasts.last?.height ?? 40) + 14, alignment: .bottom)
        }

    }

    private var totalHeight: CGFloat { toasts.reduce(0) { $0 + $1.height } + CGFloat(max(0, toasts.count - 1)) * 8 }

    private func offset(_ i: Int) -> CGFloat {
        let depth = toasts.count - 1 - i
        guard expanded else { return -7 * CGFloat(min(depth, 3)) }
        return -toasts[(i + 1)...].reduce(CGFloat(0)) { $0 + $1.height + 8 }
    }

    private var spring: Animation { .spring(duration: 0.5, bounce: 0.1) }

    private func remove(_ id: Int) {
        withAnimation(spring.reel) {
            toasts.removeAll { $0.id == id }
            if toasts.isEmpty { expanded = false }
        }
    }

    private func add(_ kind: VTKind) {
        withAnimation(spring.reel) { toasts.append(VTToast(id: nextID, kind: kind)) }
        nextID += 1
    }

    // MARK: pieces

    private func button(_ k: VTKind) -> some View {
        Button { add(k) } label: {
            Text(k.buttonTitle).font(.system(size: 15, weight: .semibold)).lineLimit(1)
                .foregroundStyle(k.buttonText).padding(.horizontal, 14).padding(.vertical, 8)
                .background(k.buttonFill, in: Capsule())
        }
        .buttonStyle(.plain).tracked("btn" + k.rawValue)
    }

    private func pill(_ t: String, id: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(t).font(.system(size: 13, weight: .semibold)).foregroundStyle(.white.opacity(0.9))
                .contentTransition(.numericText())   // label morphs in place: no ghost copy left behind
                .padding(.horizontal, 9).padding(.vertical, 5).background(Color(white: 0.2), in: RoundedRectangle(cornerRadius: 7))
        }
        .buttonStyle(.plain).tracked(id)
    }

    // MARK: autoplay

    private func move(to key: String, dx: CGFloat = 0) async {
        guard let r = rects[key] else { return }
        withAnimation(.easeInOut(duration: 0.45).reel) { pointer = CGPoint(x: r.midX + dx, y: r.midY) }
        try? await Task.sleep(for: .milliseconds(520) * Reel.slow)
        withAnimation(.easeOut(duration: 0.08).reel) { press = true }
        try? await Task.sleep(for: .milliseconds(90) * Reel.slow)
        withAnimation(.easeOut(duration: 0.1).reel) { press = false }
    }

    private func autoplay() async {
        try? await Task.sleep(for: .seconds(0.8) * Reel.slow)
        while !Task.isCancelled {
            for k in [VTKind.neutral, .positive, .negative, .info, .long, .positive] {   // 6: the expanded list must fit on the phone
                await move(to: "btn" + k.rawValue)
                add(k)
                try? await Task.sleep(for: .milliseconds(280) * Reel.slow)
            }
            await move(to: "toggle")
            withAnimation(spring.reel) { expanded = true }
            try? await Task.sleep(for: .seconds(1.2) * Reel.slow)
            for _ in 0..<2 {
                if let t = toasts.first { await move(to: "x\(t.id)"); remove(t.id) }
                try? await Task.sleep(for: .milliseconds(250) * Reel.slow)
            }
            await move(to: "toggle")
            withAnimation(spring.reel) { expanded = false }
            try? await Task.sleep(for: .seconds(1.0) * Reel.slow)
            await move(to: "clear")
            withAnimation(spring.reel) { toasts = [] }
            try? await Task.sleep(for: .seconds(1.0) * Reel.slow)
        }
    }
}

private struct VTRectKey: PreferenceKey {
    static var defaultValue: [String: CGRect] = [:]
    static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) { value.merge(nextValue()) { $1 } }
}

private extension View {
    /// Reports this view's frame (in the "vt" space) so the fake pointer can find it.
    func tracked(_ id: String) -> some View {
        background(GeometryReader { g in
            Color.clear.preference(key: VTRectKey.self, value: [id: g.frame(in: .named("vt"))])
        })
    }
}

private enum VTKind: String {
    case neutral, positive, negative, info, long

    var buttonTitle: String {
        switch self {
        case .neutral: "Neutral"
        case .positive: "Positive"
        case .negative: "Negative"
        case .info: "Info"
        case .long: "Long"
        }
    }
    var buttonFill: Color {
        switch self {
        case .neutral: Color(white: 0.17)
        case .positive: Color(white: 0.82)
        case .negative: Color(red: 0.8, green: 0.1, blue: 0.12)
        case .info, .long: Color(red: 0.2, green: 0.28, blue: 0.95)
        }
    }
    var buttonText: Color { self == .positive ? Color(white: 0.15) : .white }
    var fill: Color {
        switch self {
        case .neutral: Color(white: 0.42)
        case .positive: Color(red: 0.08, green: 0.55, blue: 0.27)
        case .negative: Color(red: 0.8, green: 0.1, blue: 0.12)
        case .info, .long: Color(red: 0.2, green: 0.28, blue: 0.95)
        }
    }
    var icon: String? {
        switch self {
        case .neutral: nil
        case .positive: "checkmark.circle"
        case .negative: "exclamationmark.triangle"
        case .info, .long: "info.circle"
        }
    }
    var text: String {
        switch self {
        case .neutral: "Toast available"
        case .positive: "Toast is done!"
        case .negative: "Toast is burned!"
        case .info: "Toasting..."
        case .long: "Your export is ready. 24 photos were saved to Files and shared with your team."
        }
    }
}

private struct VTToast: Identifiable {
    let id: Int, kind: VTKind
    var height: CGFloat { kind == .long ? 110 : 52 }
}

private struct VTToastView: View {
    let toast: VTToast, onClose: () -> Void

    var body: some View {
        let action = Text("Action!").font(.system(size: 13, weight: .semibold)).foregroundStyle(.white)
            .padding(.horizontal, 12).padding(.vertical, 5).overlay(Capsule().strokeBorder(.white.opacity(0.6), lineWidth: 1.5))
        let close = Button(action: onClose) { Image(systemName: "xmark").font(.system(size: 13, weight: .bold)).foregroundStyle(.white) }
            .buttonStyle(.plain).tracked("x\(toast.id)")
        Group {
            if toast.kind == .long {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(alignment: .top, spacing: 8) {
                        Image(systemName: "info.circle").font(.system(size: 15))
                        Text(toast.kind.text).font(.system(size: 13)).lineLimit(5)
                        close
                    }
                    action.frame(maxWidth: .infinity)
                }
            } else {
                HStack(spacing: 8) {
                    if let i = toast.kind.icon { Image(systemName: i).font(.system(size: 16)) }
                    Text(toast.kind.text).font(.system(size: 15, weight: .medium))
                    Spacer(minLength: 4)
                    action
                    close.padding(.leading, 2)
                }
            }
        }
        .foregroundStyle(.white).padding(.horizontal, 12)
        .frame(height: toast.height)
        .background(toast.kind.fill, in: RoundedRectangle(cornerRadius: 6))
    }
}

#Preview { ViewTransitions() }
