import SwiftUI

/// Four gradient-border demos cycling every ~2.5s: soft button, dark window, striped "Border" text, icon pill.
/// SwiftUI take on @flornkm's gradient border plugin.
struct GradientBorder: View {
    private let each = 2.6

    var body: some View {
        TimelineView(.animation) { ctx in
            let t = ctx.date.timeIntervalSinceReferenceDate
            let scene = Int(t / each) % 4
            let local = t.truncatingRemainder(dividingBy: each)
            let fade = min(local / 0.4, 1) * min((each - local) / 0.4, 1)
            ZStack {
                [Color.white, .black, Color(red: 0.89, green: 0.88, blue: 0.84), .white][scene].ignoresSafeArea()
                Group {
                    switch scene {
                    case 0: ButtonScene(t: t)
                    case 1: WindowScene(t: t)
                    case 2: TextScene(t: t)
                    default: PillScene(t: t)
                    }
                }
                .opacity(fade)
            }
        }
        .ignoresSafeArea()
    }
}

private struct ButtonScene: View {
    let t: Double
    var body: some View {
        let border = AngularGradient(colors: [Color(white: 0.7), .white, Color(white: 0.85), .white, Color(white: 0.7)],
                                     center: .center, angle: .degrees(t * 120))
        Text("Gradient Border").font(.system(size: 24, weight: .medium)).foregroundStyle(.black)
            .padding(.horizontal, 32).padding(.vertical, 20)
            .background(Capsule().fill(Color(white: 0.97)))
            .overlay(Capsule().strokeBorder(border, lineWidth: 2))
            .shadow(color: .black.opacity(0.12), radius: 16, y: 10)
            .overlay(alignment: .bottomTrailing) {
                Image(systemName: "cursorarrow").offset(x: 10 + 20 * sin(t), y: 22).foregroundStyle(.gray)
            }
    }
}

private struct WindowScene: View {
    let t: Double
    var body: some View {
        let border = AngularGradient(colors: [Color(white: 0.45), Color(white: 0.1), Color(white: 0.3), Color(white: 0.1), Color(white: 0.45)],
                                     center: .center, angle: .degrees(t * 60))
        HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .leading, spacing: 14) {
                ForEach(0..<9, id: \.self) { i in
                    Capsule().fill(Color(white: 0.2)).frame(width: 40 + CGFloat((i * 17) % 40), height: 8)
                }
            }
            RoundedRectangle(cornerRadius: 14).fill(Color(white: 0.09)).frame(height: 360)
        }
        .padding(20).frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 24).fill(Color(white: 0.07)))
        .overlay(RoundedRectangle(cornerRadius: 24).strokeBorder(border, lineWidth: 1.5))
        .padding(.horizontal, 24)
    }
}

private struct TextScene: View {
    let t: Double
    var body: some View {
        // gradient slides across the word; horizontal slits make the striped look
        let shift = CGFloat((t * 0.35).truncatingRemainder(dividingBy: 1))
        let g = LinearGradient(colors: [Color(red: 0.85, green: 0.3, blue: 0.2), Color(red: 0.95, green: 0.6, blue: 0.45),
                                        Color(white: 0.15), Color(red: 0.35, green: 0.6, blue: 0.85),
                                        Color(red: 0.85, green: 0.3, blue: 0.2)],
                               startPoint: UnitPoint(x: -shift, y: 0), endPoint: UnitPoint(x: 1 - shift + 1, y: 0))
        Text("Border").font(.system(size: 104, weight: .black)).minimumScaleFactor(0.5).lineLimit(1)
            .foregroundStyle(.clear)
            .overlay { g.mask { Text("Border").font(.system(size: 104, weight: .black)).minimumScaleFactor(0.5).lineLimit(1) } }
            .mask {
                VStack(spacing: 3) { ForEach(0..<40, id: \.self) { _ in Rectangle().frame(height: 3) } }
            }
            .padding(.horizontal, 16)
    }
}

private struct PillScene: View {
    let t: Double
    var body: some View {
        let border = AngularGradient(colors: [.pink.opacity(0.6), Color(red: 0.5, green: 0.8, blue: 0.95), Color(white: 0.9), .pink.opacity(0.6)],
                                     center: .center, angle: .degrees(t * 90))
        HStack(spacing: 40) {
            Image(systemName: "bookmark").font(.system(size: 34, weight: .light))
            Image(systemName: "arrowshape.turn.up.right").font(.system(size: 34, weight: .light))
        }
        .foregroundStyle(.black)
        .padding(.horizontal, 44).padding(.vertical, 34)
        .background(Capsule().fill(LinearGradient(colors: [Color(red: 0.98, green: 0.9, blue: 0.95), Color(red: 0.9, green: 0.94, blue: 0.99)],
                                                  startPoint: .leading, endPoint: .trailing)))
        .overlay(Capsule().strokeBorder(border, lineWidth: 2))
        .shadow(color: .black.opacity(0.14), radius: 24, y: 16)
    }
}

#Preview { GradientBorder() }
