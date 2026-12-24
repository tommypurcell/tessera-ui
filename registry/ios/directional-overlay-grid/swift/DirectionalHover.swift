import SwiftUI

/// Direction-aware hover: a dark overlay with lorem-ipsum text slides in from the edge the pointer
/// enters and leaves through the edge it exits. Drag a finger over the photos, or watch the fake pointer.
/// SwiftUI take on @gianablantin's CSS-only directional hover (CodePen).
struct DirectionalHover: View {
    private let rows = [2, 4, 2, 3]
    private let labels = ["213", "119", "141", "188", "108", "126", "215", "4", "218", "197", "22"]
    private let lorem = ["Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
                         "Autem possimus perspiciatis, neque quos repudiandae modi labore sed repellat dolorum magnam praesentium expedita eum tempore saepe nulla.",
                         "Quam molestias ipsa sapiente mollitia, natus."]
    private let photos = ["photo_moss", "photo_strawberry", "photo_lighthouse", "photo_mountain", "photo_autumn", "photo_bridge",
                          "photo_ocean", "photo_fog", "photo_desert", "photo_city", "photo_forest"]
    private let n = 11
    @State private var current: Int?
    @State private var edges = [Edge](repeating: .top, count: 11)
    @State private var shown = [Bool](repeating: false, count: 11)
    @State private var touching = false
    @State private var pointer: CGPoint?

    var body: some View {
        GeometryReader { geo in
            let frames = rects(geo.size)
            ZStack(alignment: .topLeading) {
                Color.black.ignoresSafeArea()
                ForEach(0..<n, id: \.self) { i in
                    tile(i, frames).frame(width: frames[i].width, height: frames[i].height)
                        .offset(x: frames[i].minX, y: frames[i].minY)
                }
                if let p = pointer {
                    Image(systemName: "cursorarrow").font(.system(size: 28)).foregroundStyle(.black, .white)
                        .shadow(radius: 2).position(x: p.x + 7, y: p.y + 9).allowsHitTesting(false)
                }
            }
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0)
                .onChanged { touching = true; move(to: $0.location, frames) }
                .onEnded { _ in touching = false; move(to: nil, frames) })
            .task {
                let start = Date.timeIntervalSinceReferenceDate
                while !Task.isCancelled {
                    try? await Task.sleep(nanoseconds: 16_000_000)
                    if !touching { move(to: autoPoint(Date.timeIntervalSinceReferenceDate - start, geo.size), frames) }
                }
            }
        }
        .ignoresSafeArea()
    }

    private func tile(_ i: Int, _ frames: [CGRect]) -> some View {
        return ZStack(alignment: .bottomTrailing) {
            Color.black
            Image(photos[i % photos.count]).resizable().scaledToFill()
                .frame(width: frames[i].width, height: frames[i].height).clipped()
            LinearGradient(colors: [.clear, Color(red: 0.05, green: 0.02, blue: 0.2).opacity(0.7)], startPoint: .center, endPoint: .bottom)
            Text("Image \(labels[i])").font(.system(size: 9)).foregroundStyle(.white.opacity(0.9)).padding(6)
            GeometryReader { g in
                Color(red: 0.12, green: 0.02, blue: 0.1).opacity(0.94)
                    .overlay(alignment: .topLeading) {
                        Text(lorem[i % 3]).font(.system(size: 9, weight: .semibold)).foregroundStyle(.white).padding(7)
                    }
                    .offset(shown[i] ? .zero : hidden(edges[i], g.size))
            }
        }
        .clipped()
    }

    private func hidden(_ e: Edge, _ s: CGSize) -> CGSize {
        switch e {
        case .top: CGSize(width: 0, height: -s.height)
        case .bottom: CGSize(width: 0, height: s.height)
        case .leading: CGSize(width: -s.width, height: 0)
        case .trailing: CGSize(width: s.width, height: 0)
        }
    }

    private func rects(_ s: CGSize) -> [CGRect] {
        var out: [CGRect] = []
        let h = s.height / Double(rows.count)
        for (r, c) in rows.enumerated() {
            let w = s.width / Double(c)
            for k in 0..<c { out.append(CGRect(x: Double(k) * w, y: Double(r) * h, width: w, height: h)) }
        }
        return out
    }

    /// The edge of `r` closest to `p`.
    private func nearestEdge(_ p: CGPoint, _ r: CGRect) -> Edge {
        let d: [(Edge, Double)] = [(.leading, abs(p.x - r.minX)), (.trailing, abs(p.x - r.maxX)),
                                   (.top, abs(p.y - r.minY)), (.bottom, abs(p.y - r.maxY))]
        return d.min { $0.1 < $1.1 }!.0
    }

    private func move(to p: CGPoint?, _ frames: [CGRect]) {
        pointer = p
        let now = p.flatMap { q in frames.firstIndex { $0.contains(q) } }
        guard now != current else { return }
        if let old = current {
            edges[old] = p.map { nearestEdge($0, frames[old]) } ?? edges[old]
            withAnimation(.easeInOut(duration: 0.3)) { shown[old] = false }
        }
        if let new = now, let p {
            var tx = Transaction(); tx.disablesAnimations = true
            withTransaction(tx) { edges[new] = nearestEdge(p, frames[new]); shown[new] = false }
            DispatchQueue.main.async { withAnimation(.easeInOut(duration: 0.3)) { shown[new] = true } }
        }
        current = now
    }

    /// Fake pointer: glides between waypoints so it crosses tiles from all four sides.
    private func autoPoint(_ t: Double, _ s: CGSize) -> CGPoint {
        let way: [(Double, Double)] = [(0.2, 0.05), (0.2, 0.22), (0.8, 0.22), (0.8, 0.4), (0.1, 0.4), (0.4, 0.4),
                                       (0.4, 0.62), (0.75, 0.62), (0.75, 0.88), (0.2, 0.88), (0.2, 0.7), (0.6, 0.55), (0.6, 0.1)]
        let seg = t / 1.0, i = Int(seg) % way.count, f = seg - seg.rounded(.down)
        let a = way[i], b = way[(i + 1) % way.count]
        return CGPoint(x: (a.0 + (b.0 - a.0) * f) * s.width, y: (a.1 + (b.1 - a.1) * f) * s.height)
    }
}
