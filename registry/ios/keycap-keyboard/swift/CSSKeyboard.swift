import SwiftUI

/// Soft pastel keyboard on a light page: keys sink when pressed. Autoplay types words; tap any key too.
/// SwiftUI take on @NanouuSymeon's pure CSS keyboard.
struct CSSKeyboard: View {
    private let words = ["SWIFT", "HELLO", "CODE", "KEYS"]
    @State private var pressed: String?

    var body: some View {
        GeometryReader { geo in
            // The keyboard is wide, so lay it out sideways: rotated 90 degrees it fills the tall screen.
            let kbW = geo.size.height - 70, kbH = geo.size.width - 40
            ZStack {
                Color(white: 0.955).ignoresSafeArea()
                keyboard(width: kbW, height: kbH)
                    .frame(width: kbW, height: kbH)
                    .rotationEffect(.degrees(90))
                    .position(x: geo.size.width / 2, y: geo.size.height / 2)
            }
        }
        .ignoresSafeArea()
        .task {
            var i = 0
            while !Task.isCancelled {
                for ch in words[i % words.count] {
                    await press(String(ch))
                    try? await Task.sleep(for: .milliseconds(150))
                }
                try? await Task.sleep(for: .seconds(0.9))
                i += 1
            }
        }
    }

    private func keyboard(width: CGFloat, height: CGFloat) -> some View {
        let gap: CGFloat = 8
        let keyH = min(64, (height - gap * 4) / 5)
        return VStack(spacing: gap) {
            ForEach(KBData.rows.indices, id: \.self) { r in
                let row = KBData.rows[r]
                let unit = (width - gap * CGFloat(row.count - 1)) / row.reduce(0) { $0 + $1.weight }
                HStack(spacing: gap) {
                    ForEach(row, id: \.label) { key in
                        KeyView(key: key, down: pressed == key.label)
                            .frame(width: unit * key.weight, height: keyH)
                            .onTapGesture { Task { await press(key.label) } }
                    }
                }
            }
        }
    }

    private func press(_ label: String) async {
        withAnimation(.easeOut(duration: 0.08)) { pressed = label }
        try? await Task.sleep(for: .milliseconds(140))
        withAnimation(.spring(duration: 0.2, bounce: 0.3)) { pressed = nil }
    }
}

private struct Key { let label: String, weight: Double, color: Color? }

private enum KBData {
    static func k(_ l: String, _ w: Double = 1, _ c: Color? = nil) -> Key { Key(label: l, weight: w, color: c) }
    static let rows: [[Key]] = [
        [k("💀", 1.3, .red)] + "1234567890_=".map { k(String($0)) } + [k("🎨", 1.6, .yellow)],
        [k("🌵", 1.5, .mint)] + "QWERTYUIOP[]\\".map { k(String($0)) },
        [k("🧢", 1.8, .cyan)] + "ASDFGHJKL;\"".map { k(String($0)) } + [k("🔫", 1.8, .pink)],
        [k("🔥", 2.2, .orange)] + "ZXCVBNM,.?".map { k(String($0)) } + [k("〰️", 2.4, .indigo)],
        [k("ctrl", 1.4, .purple), k("alt", 1.4, .purple), k("cmd", 1.4, .purple), k("space", 7), k("cmd ", 1.4, .purple), k("alt ", 1.4, .purple)],
    ]
}

private struct KeyView: View {
    let key: Key, down: Bool

    var body: some View {
        RoundedRectangle(cornerRadius: 10)
            .fill((key.color ?? .white).opacity(key.color == nil ? 1 : 0.6))
            .overlay(
                Text(key.label == "space" ? "" : key.label.trimmingCharacters(in: .whitespaces))
                    .font(.system(size: key.label.count > 2 ? 17 : 22, weight: .semibold))
                    .foregroundStyle(.black.opacity(0.8)).minimumScaleFactor(0.5).lineLimit(1)
            )
            .shadow(color: .black.opacity(down ? 0.08 : 0.2), radius: down ? 1 : 4, y: down ? 0.5 : 3)
            .offset(y: down ? 4 : 0)
            .scaleEffect(down ? 0.96 : 1)
    }
}

#Preview { CSSKeyboard() }
