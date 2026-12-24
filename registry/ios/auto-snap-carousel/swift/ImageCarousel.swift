import SwiftUI

/// The post's pink-to-purple card with a dark code window (`scroll-snap-type: x mandatory` / `scroll-snap-align: start`),
/// plus the carousel that CSS makes: slides snap to the start edge and advance by themselves.
/// SwiftUI take on @Prathkum's CSS-only image carousel. iOS 17+.
struct ImageCarousel: View {
    private let slides: [(image: String, color: Color)] = [
        ("surf", .teal), ("ski", .indigo), ("climb", .green), ("dance", .purple), ("run", .orange),
    ]
    @State private var current: Int? = 0

    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(red: 0.84, green: 0.3, blue: 0.5), Color(red: 0.42, green: 0.33, blue: 0.85)],
                           startPoint: .leading, endPoint: .trailing).ignoresSafeArea()
            VStack(spacing: 28) {
                codeWindow
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 0) {
                        ForEach(slides.indices, id: \.self) { i in
                            ZStack {
                                Rectangle().fill(slides[i].color.gradient)
                                Image(slides[i].image).resizable().scaledToFit().padding(20)
                            }
                            .frame(width: 330, height: 260)
                            .id(i)
                        }
                    }
                    .scrollTargetLayout()
                }
                .scrollTargetBehavior(.viewAligned)
                .scrollPosition(id: $current)
                .frame(width: 330, height: 260)
                .clipShape(RoundedRectangle(cornerRadius: 14))
                .shadow(color: .black.opacity(0.3), radius: 16, y: 8)
            }
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.6))
                withAnimation(.easeInOut(duration: 0.6)) { current = ((current ?? 0) + 1) % slides.count }
            }
        }
    }

    private var codeWindow: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 7) {
                ForEach([Color.red, .yellow, .green], id: \.self) { Circle().fill($0).frame(width: 11, height: 11) }
            }
            codeBlock(".container", "scroll-snap-type", "x mandatory", .cyan)
            codeBlock(".slides", "scroll-snap-align", "start", .red)
        }
        .padding(18).frame(width: 330, alignment: .leading)
        .background(Color(red: 0.09, green: 0.1, blue: 0.11), in: RoundedRectangle(cornerRadius: 8))
    }

    private func codeBlock(_ sel: String, _ prop: String, _ val: String, _ valColor: Color) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(sel).foregroundStyle(Color(red: 0.65, green: 0.85, blue: 0.4)) + Text(" {").foregroundStyle(.white)
            Text("    \(prop): ").foregroundStyle(Color(red: 0.7, green: 0.5, blue: 0.85))
                + Text(val).foregroundStyle(valColor) + Text(";").foregroundStyle(.white)
            Text("}").foregroundStyle(.white)
        }
        .font(.system(size: 13, design: .monospaced))
    }
}

#Preview { ImageCarousel() }
