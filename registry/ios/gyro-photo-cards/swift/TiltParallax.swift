import SwiftUI
import CoreMotion

/// Indigo screen with a photo card whose layers (photo, title, sheen) shift at different depths as the
/// phone tilts (CoreMotion), plus a fake idle tilt and drag-to-tilt. SwiftUI take on @kevinahmad's parallax card.
struct TiltParallax: View {
    @StateObject private var motion = TiltMotion()
    @State private var drag: CGSize?

    private let pages = [Page(photo: "photo_mountain", title: "Alps"),
                         Page(photo: "photo_lighthouse", title: "Maine"),
                         Page(photo: "photo_desert", title: "Sahara")]
    private let cardW: CGFloat = 310, cardH: CGFloat = 560

    var body: some View {
        TimelineView(.animation) { ctx in
            let tilt = currentTilt(ctx.date)
            let (i, u) = Reel.stepPhase(ctx.date, count: pages.count, move: 0.7, hold: 3.3)
            let pos = Double(i - 1) + (u > 3.3 ? Reel.smoothstep((u - 3.3) / 0.7) : 0)   // wraps round the 3 pages
            ZStack {
                LinearGradient(colors: [Color(red: 0.25, green: 0.12, blue: 0.75), Color(red: 0.15, green: 0.07, blue: 0.5)],
                               startPoint: .top, endPoint: .bottom)
                VStack(spacing: 6) {
                    Text("Tilt your phone").font(.system(size: 22, weight: .semibold))
                    Text("Explore").font(.system(size: 15, weight: .medium)).opacity(0.7)
                }
                .foregroundStyle(.white)
                .offset(x: tilt.x * 6, y: tilt.y * 6)
                .position(x: 201, y: 115)

                ZStack {
                    ForEach(pages.indices, id: \.self) { k in
                        card(pages[k], tilt: tilt)
                            .offset(x: wrap(Double(k) - pos) * (cardW + 14))
                    }
                }
                .frame(width: 402, height: cardH)
                .position(x: 201, y: 478)

                HStack(spacing: 7) {
                    ForEach(pages.indices, id: \.self) { k in
                        Circle().fill(.white.opacity(abs(wrap(Double(k) - pos)) < 0.5 ? 1 : 0.4))
                            .frame(width: 6, height: 6)
                    }
                }
                .position(x: 201, y: 800)
            }
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0)
                .onChanged { drag = $0.translation }
                .onEnded { _ in drag = nil })
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .ignoresSafeArea()
        .onAppear { motion.start() }
        .onDisappear { motion.stop() }
    }

    /// Signed distance to a page on the 3-page ring, in -1.5...1.5.
    private func wrap(_ d: Double) -> Double { d - 3 * (d / 3).rounded() }

    /// Tilt in -1...1 on each axis: finger drag first, then real device motion, else the looping fake tilt.
    private func currentTilt(_ date: Date) -> CGPoint {
        if let drag { return CGPoint(x: max(-1, min(1, drag.width / 120)), y: max(-1, min(1, drag.height / 120))) }
        if let real = motion.reading { return real }
        let t = date.timeIntervalSinceReferenceDate / Reel.slow
        return CGPoint(x: sin(2 * .pi * t / 6), y: 0.7 * sin(2 * .pi * t / 4))   // both periods divide 12 s: seamless loop
    }

    private func card(_ page: Page, tilt: CGPoint) -> some View {
        ZStack {
            // back layer: the photo, oversized, drifts against the tilt
            Image(page.photo).resizable().scaledToFill()
                .frame(width: cardW + 60, height: cardH + 60)
                .offset(x: -tilt.x * 22, y: -tilt.y * 22)
            LinearGradient(colors: [.black.opacity(0.25), .clear, .clear], startPoint: .top, endPoint: .bottom)
            // light sheen slides across with the tilt
            LinearGradient(colors: [.clear, .white.opacity(0.28), .clear], startPoint: .leading, endPoint: .trailing)
                .frame(width: 140).rotationEffect(.degrees(20)).blendMode(.plusLighter)
                .offset(x: tilt.x * 200, y: tilt.y * 60)
            // front layer: the title floats above the photo and moves with the tilt
            Text(page.title)
                .font(.system(size: 26, weight: .bold)).foregroundStyle(.white)
                .shadow(color: .black.opacity(0.35), radius: 8, x: -tilt.x * 6, y: 4)
                .offset(x: tilt.x * 26, y: tilt.y * 22 - cardH / 2 + 50)
        }
        .frame(width: cardW, height: cardH)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .shadow(color: .black.opacity(0.4), radius: 24, x: -tilt.x * 14, y: 16 - tilt.y * 10)
        .rotation3DEffect(.degrees(tilt.x * 12), axis: (x: 0, y: 1, z: 0), perspective: 0.6)
        .rotation3DEffect(.degrees(-tilt.y * 12), axis: (x: 1, y: 0, z: 0), perspective: 0.6)
    }
}

private struct Page { let photo: String, title: String }

/// CoreMotion wrapper: `reading` is the smoothed tilt while real data is flowing, nil on the Simulator.
private final class TiltMotion: ObservableObject {
    private let manager = CMMotionManager()
    private var last = Date.distantPast
    private var smooth = CGPoint.zero
    private var raw: CGPoint?

    /// Latest tilt, or nil when no sample arrived in the last second.
    var reading: CGPoint? { Date().timeIntervalSince(last) < 1 ? raw : nil }

    func start() {
        guard manager.isDeviceMotionAvailable else { return }
        manager.deviceMotionUpdateInterval = 1 / 60
        manager.startDeviceMotionUpdates(to: .main) { [weak self] m, _ in
            guard let self, let a = m?.attitude else { return }
            // roll = left/right tilt, pitch = forward/back (about 40 deg from holding upright to flat), relative to a held pose
            let x = max(-1, min(1, a.roll / 0.5))
            let y = max(-1, min(1, (a.pitch - 0.9) / 0.5))
            smooth = CGPoint(x: smooth.x + (x - smooth.x) * 0.2, y: smooth.y + (y - smooth.y) * 0.2)
            raw = smooth
            last = Date()
        }
    }

    func stop() { manager.stopDeviceMotionUpdates() }
}

#Preview { TiltParallax() }
