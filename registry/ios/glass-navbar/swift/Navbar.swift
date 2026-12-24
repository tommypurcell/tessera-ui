import SwiftUI

let navy = Color(red: 0.04, green: 0.07, blue: 0.15)

struct Navbar: View {
    let tabs = ["Home", "About", "Services",
                "Projects", "Contact"]
    @State var selected = "Home"
    @Namespace var ns

    var body: some View {
        ZStack {
            navy.ignoresSafeArea()
            bar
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
            .onTapGesture {
                withAnimation(.bouncy) {
                    selected = tab
                }
            }
    }

    var pill: some View {
        Capsule()
            .fill(.cyan.gradient)
            .shadow(color: .cyan, radius: 8)
            .matchedGeometryEffect(id: "pill", in: ns)
    }
}
