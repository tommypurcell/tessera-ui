import SwiftUI

// Tessera preview screen (added for the library, not in the original project): Navbar's bar and pill,
// line for line, with a timer that taps through the tabs (About → Services → Projects → Contact → Home,
// one every 1.2 s) so the Simulator recording needs no finger. Zoomed 1.15× like the end of the X clip.
// Navbar.swift is the component; this file is only for the preview.
struct GlassNavbarScreen: View {
    let tabs = ["Home", "About", "Services",
                "Projects", "Contact"]
    @State var selected = "Home"
    @Namespace var ns

    var body: some View {
        ZStack {
            navy.ignoresSafeArea()
            bar.scaleEffect(1.15)
        }
        .preferredColorScheme(.dark)
        .task {
            while !Task.isCancelled {
                let t = Date().timeIntervalSince1970
                try? await Task.sleep(for: .seconds((floor(t / 1.2) + 1) * 1.2 - t))
                let next = tabs[(tabs.firstIndex(of: selected)! + 1) % tabs.count]
                withAnimation(.bouncy) {
                    selected = next
                }
            }
        }
    }

    var bar: some View {
        HStack(spacing: 2) {
            ForEach(tabs, id: \.self) { tab in
                tabButton(tab)
            }
        }
        .padding(6)
        .background(.ultraThinMaterial, in: .capsule)
        .overlay(Capsule().stroke(.gray, lineWidth: 0.5))
        .shadow(color: .black, radius: 15, y: 10)
    }

    func tabButton(_ tab: String) -> some View {
        Text(tab)
            .font(.caption.weight(.medium))
            .foregroundStyle(.white)
            .padding(.horizontal, 10)
            .padding(.vertical, 8)
            .background {
                if selected == tab { pill }
            }
    }

    var pill: some View {
        Capsule()
            .fill(.cyan.gradient)
            .shadow(color: .cyan, radius: 8)
            .matchedGeometryEffect(id: "pill", in: ns)
    }
}
