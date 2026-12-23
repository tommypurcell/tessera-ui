import SwiftUI

/// Marathon game loading spinner: a grid of dots where a pixel creature morphs butterfly, dust, capsule, moth,
/// butterfly, all computed in a Metal shader (ShaderSpinner.metal). SwiftUI take on @DubThinkDev's post.
struct ShaderSpinner: View {
    private let loop = 30.0   // three 10 s creature cycles, so the butterfly variants repeat seamlessly

    var body: some View {
        GeometryReader { geo in
            let side = geo.size.width * 0.8
            let origin = CGPoint(x: (geo.size.width - side) / 2, y: geo.size.height * 0.4 - side / 2)
            TimelineView(.animation) { ctx in
                let t = (ctx.date.timeIntervalSinceReferenceDate / Reel.slow).truncatingRemainder(dividingBy: loop)
                Rectangle().fill(Color(red: 0.055, green: 0.058, blue: 0.07))
                    .colorEffect(ShaderLibrary.shaderSpinner(.float2(origin), .float(side / 29), .float(t)))
            }
        }
        .background(Color(red: 0.055, green: 0.058, blue: 0.07))
        .overlay(alignment: .bottom) { Banner() }
        .ignoresSafeArea()
    }
}

/// The lime strip along the bottom of the post's video.
private struct Banner: View {
    var body: some View {
        HStack(spacing: 10) {
            Text("LOADING").font(.system(size: 17, weight: .heavy))
            Spacer()
            Text("28 93").font(.system(size: 9, weight: .medium, design: .monospaced))
            Text("SWIFTUI").font(.system(size: 20, weight: .black).width(.condensed))
        }
        .foregroundStyle(.black)
        .padding(.horizontal, 12)
        .padding(.bottom, 34)
        .frame(height: 84, alignment: .bottom)
        .frame(maxWidth: .infinity)
        .background(Color(red: 0.78, green: 1.0, blue: 0.02))
    }
}

#Preview { ShaderSpinner() }
