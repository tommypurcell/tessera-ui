import SwiftUI

/// A monospace "#0001: Some item" list with soft grey shadows that appear at the top or bottom only
/// when there is more to scroll. Shadows sit behind; cover strips scroll with the content and hide
/// them at each end. SwiftUI take on @jh3yy's CSS `background-attachment: local` trick.
struct ScrollIndicators: View {
    private let bg = Color(red: 0.98, green: 0.99, blue: 0.98)

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            bg.overlay(Grid()).ignoresSafeArea()
            Text("overscroll\nindicators").font(.system(size: 44, weight: .heavy)).multilineTextAlignment(.trailing)
                .foregroundStyle(.black.opacity(0.1)).padding(.trailing, 20).padding(.bottom, 50)
            GeometryReader { g in scroller.frame(width: 300, height: g.size.height * 0.6).position(x: g.size.width / 2, y: g.size.height * 0.55) }.ignoresSafeArea()
        }
    }

    private var scroller: some View {
        ZStack {
            bg
            // Fixed shadows: soft grey ellipses poking half a body in from each edge.
            VStack {
                Ellipse().fill(.black.opacity(0.4)).frame(height: 18).blur(radius: 6).padding(.horizontal, -30).offset(y: -9)
                Spacer()
                Ellipse().fill(.black.opacity(0.4)).frame(height: 18).blur(radius: 6).padding(.horizontal, -30).offset(y: 9)
            }
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    ForEach(1...60, id: \.self) { n in
                        Text("#\(String(format: "%04d", n)): \(n == 1 ? "Watch here \u{1F446}" : "Some item")")
                            .font(.system(size: 17, design: .monospaced)).foregroundStyle(.black.opacity(0.85))
                    }
                }
                .padding(.vertical, 32).padding(.horizontal, 24)
                .frame(maxWidth: .infinity, alignment: .leading)
                // Covers scroll with the content (CSS: `local` attachment).
                .background { VStack { bg.frame(height: 30); Spacer(); bg.frame(height: 30) } }
            }
        }
        .clipped()
    }
}

private struct Grid: View {
    var body: some View {
        Canvas { ctx, size in
            var p = Path()
            for x in stride(from: 0, to: size.width, by: 32) { p.move(to: .init(x: x, y: 0)); p.addLine(to: .init(x: x, y: size.height)) }
            for y in stride(from: 0, to: size.height, by: 32) { p.move(to: .init(x: 0, y: y)); p.addLine(to: .init(x: size.width, y: y)) }
            ctx.stroke(p, with: .color(.black.opacity(0.06)), lineWidth: 1)
        }
    }
}

#Preview { ScrollIndicators() }
