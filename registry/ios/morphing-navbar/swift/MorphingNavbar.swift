import SwiftUI

/// Sticky navbar that morphs from a flat full-width bar into a floating frosted pill once the page scrolls.
/// SwiftUI take on @mannupaaji's CSS scroll-state(stuck: top) navbar demo.
struct MorphingNavbar: View {
    @State private var offset: CGFloat = 0

    var body: some View {
        let p = min(max(offset / 50, 0), 1)   // 0 = at top, 1 = stuck
        ZStack(alignment: .top) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Hero().padding(.top, 110)
                    AppMock().padding(.top, 48)
                }
                .padding(.horizontal, 20)
                .background(RoundedRectangle(cornerRadius: 28).fill(.white))  // white page card
                .padding(.horizontal, 12).padding(.top, 12)
                .onGeometryChange(for: CGFloat.self) { -$0.frame(in: .global).minY } action: { offset = $0 }
            }
            .ignoresSafeArea()
            Bar(p: p).zIndex(10)   // always above the scrolling content
        }
        .background(
            Image("photo_forest").resizable().scaledToFill().ignoresSafeArea()
                .overlay(Color.black.opacity(0.15))
        )
    }
}

private struct Bar: View {
    let p: CGFloat

    var body: some View {
        HStack(spacing: 9) {
            Image(systemName: "a.square.fill").font(.body)
            Text("FameOnly").font(.system(size: 12, weight: .semibold)).lineLimit(1).fixedSize()
            Spacer(minLength: 4)
            ForEach(["Product", "Resources", "Contact"], id: \.self) {
                Text($0).font(.system(size: 11)).foregroundStyle(.black.opacity(0.7)).lineLimit(1).fixedSize()
            }
            Text("Try for free").font(.system(size: 11, weight: .medium)).foregroundStyle(.white).lineLimit(1).fixedSize()
                .padding(.horizontal, 10).padding(.vertical, 8).background(Capsule().fill(.black))
        }
        .padding(.horizontal, 12)
        .frame(height: 52)
        .background(
            RoundedRectangle(cornerRadius: 26 * p)
                .fill(.white.opacity(0.92 * p))
                .shadow(color: .black.opacity(0.14 * p), radius: 14, y: 6)
        )
        .padding(.horizontal, 12 + 8 * p)
        .padding(.top, 58 - 4 * p)
        .ignoresSafeArea(edges: .top)
    }
}

private struct Hero: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("We raised $69M seed funding").font(.system(size: 11)).foregroundStyle(.gray)
                .padding(.horizontal, 10).padding(.vertical, 5)
                .overlay(Capsule().stroke(.gray.opacity(0.3)))
            Text("Boost your workflow with modern tools.")
                .font(.system(size: 40, weight: .medium)).tracking(-1.5).foregroundStyle(Color(white: 0.1))
            Text("Our AI-powered platform identifies and qualifies potential customers, so you can focus on closing deals instead of chasing cold leads.")
                .font(.system(size: 15)).foregroundStyle(.gray)
            HStack(spacing: 16) {
                Text("Get Started \u{2192}").font(.system(size: 14, weight: .medium)).foregroundStyle(.white)
                    .padding(.horizontal, 18).padding(.vertical, 11).background(Capsule().fill(.black))
                Text("Learn More").font(.system(size: 14, weight: .medium)).foregroundStyle(.black)
            }
        }
    }
}

/// Fake app screenshot: three kanban columns of grey rows, with the purple/orange corner wedge.
private struct AppMock: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 5) {
                Circle().fill(.red); Circle().fill(.yellow); Circle().fill(.green)
            }.frame(height: 8)
            ForEach(["Backlog", "Todo", "In Progress"], id: \.self) { col in
                Text(col).font(.system(size: 12, weight: .semibold)).padding(.top, 8)
                ForEach(0..<5, id: \.self) { i in
                    VStack(alignment: .leading, spacing: 6) {
                        Capsule().fill(Color(white: 0.85)).frame(width: 60, height: 6)
                        Capsule().fill(Color(white: 0.7)).frame(height: 8)
                        Capsule().fill(Color(white: 0.7)).frame(width: 150 + CGFloat(i % 3) * 30, height: 8)
                    }
                    .padding(12).frame(maxWidth: .infinity, alignment: .leading)
                    .background(RoundedRectangle(cornerRadius: 10).fill(Color(white: 0.97)))
                    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color(white: 0.9)))
                }
            }
        }
        .padding(14)
        .background(RoundedRectangle(cornerRadius: 16).fill(.white).shadow(color: .black.opacity(0.1), radius: 20, y: 8))
        .overlay(alignment: .bottomTrailing) {
            Wedge().fill(LinearGradient(colors: [.purple, .orange], startPoint: .bottom, endPoint: .topTrailing))
                .frame(width: 90, height: 90).clipShape(RoundedRectangle(cornerRadius: 16))
        }
        .padding(.bottom, 80)
    }
}

private struct Wedge: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.maxX, y: r.minY + 20)); p.addLine(to: CGPoint(x: r.maxX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX + 30, y: r.maxY)); p.closeSubpath()
        return p
    }
}

#Preview { MorphingNavbar() }
