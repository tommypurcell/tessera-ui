import SwiftUI

/// A docs page whose side panels fade out (not pop) as the window gets narrower, then return.
/// Autoplay resizes the window; drag the handle on its right edge too.
/// SwiftUI take on @micka_design's CSS display:none transition (@starting-style + allow-discrete).
struct HiddenPanels: View {
    @State private var width: Double = 372
    @State private var dragStart: Double?

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
                .overlay { Image("photo_desert").resizable().scaledToFill() }
                .clipped()
            DocsWindow(width: width)
                .frame(width: width, height: 560)
                .background(Color(white: 0.97), in: RoundedRectangle(cornerRadius: 10))
                .clipShape(RoundedRectangle(cornerRadius: 10))
                .shadow(color: .black.opacity(0.35), radius: 20, y: 10)
                .overlay(alignment: .trailing) {
                    Capsule().fill(.white.opacity(0.8)).frame(width: 5, height: 50).offset(x: 10)
                        .padding(.vertical, 20).contentShape(Rectangle().inset(by: -14)).offset(x: 0)
                        .gesture(DragGesture()
                            .onChanged { v in
                                let s = dragStart ?? width
                                dragStart = s
                                width = min(372, max(190, s + v.translation.width))
                            }
                            .onEnded { _ in dragStart = nil })
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(.leading, 15)
        }
        .task {
            let stops: [Double] = [372, 300, 230, 190, 260, 372]
            var i = 0
            try? await Task.sleep(for: .seconds(1))
            while !Task.isCancelled {
                withAnimation(.easeInOut(duration: 1.0)) { width = stops[i % stops.count] }
                i += 1
                try? await Task.sleep(for: .seconds(1.5))
            }
        }
    }
}

/// Reads the window width on every animation frame so each panel fades at its own threshold.
private struct DocsWindow: View, Animatable {
    var width: Double
    var animatableData: Double {
        get { width }
        set { width = newValue }
    }
    private var rightShown: Double { min(1, max(0, (width - 310) / 40)) }
    private var leftShown: Double { min(1, max(0, (width - 240) / 40)) }

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 4) {  // browser bar
                Text("fluidfunctionalism.com").foregroundStyle(.black)
                Text("/ Fluid Functionalism").foregroundStyle(.gray)
                Spacer()
            }
            .font(.system(size: 9)).padding(.horizontal, 10).frame(height: 28)
            Divider()
            HStack(alignment: .top, spacing: 0) {
                sidebar.frame(width: 80 * leftShown, alignment: .leading).opacity(leftShown).clipped()
                content.frame(maxWidth: .infinity)
                right.frame(width: 90 * rightShown, alignment: .leading).opacity(rightShown).clipped()
            }
            Spacer(minLength: 0)
        }
    }

    private var sidebar: some View {
        VStack(alignment: .leading, spacing: 7) {
            ForEach(["Showcase", "Introduction", "Scrollbars", "Accordion", "Alert", "Badge", "Button", "Checkbox", "Dialog", "Input", "Select", "Switch", "Tabs", "Toast", "Tooltip"], id: \.self) { n in
                Text(n).font(.system(size: 8, weight: n == "Scrollbars" ? .semibold : .regular))
                    .padding(.horizontal, 5).padding(.vertical, 2).frame(width: 70, alignment: .leading)
                    .background(n == "Scrollbars" ? Color(white: 0.9) : .clear, in: RoundedRectangle(cornerRadius: 4))
            }
        }
        .foregroundStyle(.black.opacity(0.7)).padding(.top, 12).padding(.leading, 8)
    }

    private var content: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Scrollbars").font(.system(size: 20, weight: .bold)).foregroundStyle(.black)
            Text("A scrollbar that stays out of the way but never disappears, over shadcn's scroll-fade as the baseline edge treatment, restyled to the shape system.")
                .font(.system(size: 8.5)).foregroundStyle(.black.opacity(0.6))
            Text("Installation").font(.system(size: 11, weight: .semibold)).foregroundStyle(.black).padding(.top, 6)
            Text("npx shadcn@latest add https://www.fluidfunctionalism.com/r/base/scroll-area.json")
                .font(.system(size: 7.5, design: .monospaced)).foregroundStyle(.black.opacity(0.8)).lineLimit(2)
            Text("The problem").font(.system(size: 11, weight: .semibold)).foregroundStyle(.black).padding(.top, 6)
            Text("macOS hides the scrollbar until you start scrolling, so a clipped list gives no sign it has more below.")
                .font(.system(size: 8.5)).foregroundStyle(.black.opacity(0.6))
            HStack(spacing: 8) {
                ForEach(0..<2, id: \.self) { _ in
                    VStack(alignment: .leading, spacing: 4) {
                        ForEach(["v1.2.0", "v1.1.9", "v1.1.8", "v1.1.7", "v1.1.6", "v1.1.5", "v1.1.4"], id: \.self) { v in
                            Text("\(v) - maintenance release").font(.system(size: 7)).foregroundStyle(.black.opacity(0.7))
                            Divider()
                        }
                    }
                    .padding(6).frame(maxWidth: .infinity).overlay(RoundedRectangle(cornerRadius: 6).strokeBorder(.black.opacity(0.12)))
                }
            }
            .padding(.top, 6)
        }
        .padding(.horizontal, 12).padding(.top, 26)
    }

    private var right: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Make them yours").font(.system(size: 8, weight: .semibold))
            ForEach(["Theme: System", "Radius: Rounded", "Icons: Untitled UI", "Spacing: Base UI"], id: \.self) {
                Text($0).font(.system(size: 7.5)).foregroundStyle(.black.opacity(0.6))
            }
        }
        .foregroundStyle(.black).padding(.top, 14).padding(.leading, 6).frame(width: 90, alignment: .leading)
    }
}

#Preview { HiddenPanels() }
