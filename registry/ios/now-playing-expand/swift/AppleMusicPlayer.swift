import SwiftUI

/// Apple Music now-playing: a mini player expands into the full player (artwork, title, scrubber,
/// transport, volume) and back; the artwork shrinks while paused. Autoplays; tap to toggle.
/// SwiftUI take on @samselikoff's Framer Motion rebuild.
struct AppleMusicPlayer: View {
    @Namespace private var ns
    @State private var expanded = true
    @State private var playing = true
    @State private var elapsed = 10
    @State private var step = 0

    private let loop = Timer.publish(every: 2.0, on: .main, in: .common).autoconnect()
    private let clock = Timer.publish(every: 1.0, on: .main, in: .common).autoconnect()
    private let lilac = Color(red: 0.72, green: 0.68, blue: 0.82)

    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(red: 0.11, green: 0.12, blue: 0.40), Color(red: 0.19, green: 0.11, blue: 0.33)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
            if expanded { full } else { mini }
        }
        .ignoresSafeArea()
        .animation(.spring(response: 0.6, dampingFraction: 0.82), value: expanded)
        .animation(.spring(response: 0.5, dampingFraction: 0.65), value: playing)
        .onTapGesture { expanded.toggle() }
        .onReceive(clock) { _ in if playing { elapsed += 1 } }
        .onReceive(loop) { _ in
            // Idle loop: pause, play, collapse, expand.
            step += 1
            switch step % 4 {
            case 1: playing = false
            case 2: playing = true
            case 3: expanded = false
            default: expanded = true
            }
        }
    }

    private var artwork: some View {
        ZStack {
            LinearGradient(colors: [.indigo, .purple, .pink, .orange], startPoint: .topLeading, endPoint: .bottomTrailing)
            Image("dance").resizable().scaledToFit().padding(.top, expanded ? 24 : 4)
        }
        .clipShape(RoundedRectangle(cornerRadius: expanded ? 22 : 8))
        .matchedGeometryEffect(id: "art", in: ns)
        .scaleEffect(expanded && !playing ? 0.82 : 1)
        .shadow(color: .black.opacity(expanded ? 0.45 : 0), radius: 28, y: 18)
    }

    private var titles: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("Paper Lanterns").font(.system(size: expanded ? 28 : 16, weight: expanded ? .regular : .semibold)).foregroundStyle(.white)
            Text("Juniper & The Tides").font(.system(size: expanded ? 26 : 13)).foregroundStyle(lilac)
        }
        .lineLimit(1).minimumScaleFactor(0.6)
        .matchedGeometryEffect(id: "titles", in: ns)
    }

    private func playIcon(_ size: CGFloat) -> some View {
        Image(systemName: playing ? "pause.fill" : "play.fill")
            .font(.system(size: size)).foregroundStyle(.white)
            .contentTransition(.symbolEffect(.replace))
            .matchedGeometryEffect(id: "play", in: ns)
    }

    private var mini: some View {
        VStack(spacing: 14) {
            ForEach(0..<7, id: \.self) { _ in
                RoundedRectangle(cornerRadius: 10).fill(.white.opacity(0.07)).frame(height: 58)
            }
            Spacer()
            HStack(spacing: 12) {
                artwork.frame(width: 48, height: 48)
                titles
                Spacer()
                playIcon(24)
                Image(systemName: "forward.fill").font(.system(size: 24)).foregroundStyle(.white)
            }
            .padding(10)
            .background(Color(red: 0.2, green: 0.17, blue: 0.4), in: RoundedRectangle(cornerRadius: 14))
            .padding(.bottom, 44)
        }
        .padding(.horizontal, 16).padding(.top, 80)
    }

    private var full: some View {
        VStack(spacing: 0) {
            Capsule().fill(.white.opacity(0.3)).frame(width: 40, height: 5).padding(.top, 70)
            artwork.aspectRatio(1, contentMode: .fit).padding(.horizontal, 24).padding(.top, 36)
            HStack {
                titles
                Spacer()
                Image(systemName: "ellipsis").font(.system(size: 16, weight: .bold)).foregroundStyle(.white)
                    .frame(width: 34, height: 34).background(.white.opacity(0.15), in: Circle())
            }
            .padding(.horizontal, 28).padding(.top, 36)
            VStack(spacing: 8) {
                track(fill: Double(elapsed) / 186, thumb: 5, height: 4)
                HStack {
                    Text("0:\(String(format: "%02d", elapsed % 60))")
                    Spacer()
                    Label("Dolby Atmos", systemImage: "waveform").labelStyle(.titleOnly)
                    Spacer()
                    Text("-\((186 - elapsed) / 60):\(String(format: "%02d", (186 - elapsed) % 60))")
                }
                .font(.system(size: 14, design: .monospaced)).foregroundStyle(lilac.opacity(0.6))
            }
            .padding(.horizontal, 28).padding(.top, 22)
            Spacer()
            HStack {
                Image(systemName: "backward.fill").font(.system(size: 38))
                Spacer()
                playIcon(52)
                Spacer()
                Image(systemName: "forward.fill").font(.system(size: 38))
            }
            .foregroundStyle(.white).padding(.horizontal, 52)
            Spacer()
            HStack(spacing: 12) {
                Image(systemName: "speaker.fill").font(.caption)
                track(fill: 0.55, thumb: 20, height: 4)
                Image(systemName: "speaker.wave.3.fill").font(.caption)
            }
            .foregroundStyle(lilac).padding(.horizontal, 28)
            HStack {
                Image(systemName: "quote.bubble"); Spacer()
                Image(systemName: "airplayaudio"); Spacer()
                Image(systemName: "list.bullet")
            }
            .font(.system(size: 24)).foregroundStyle(lilac).padding(.horizontal, 60).padding(.top, 26).padding(.bottom, 50)
        }
    }

    private func track(fill: Double, thumb: CGFloat, height: CGFloat) -> some View {
        GeometryReader { g in
            Capsule().fill(.white.opacity(0.25)).frame(height: height)
                .overlay(alignment: .leading) {
                    Capsule().fill(.white.opacity(0.9)).frame(width: g.size.width * fill, height: height)
                }
                .overlay(alignment: .leading) {
                    Circle().fill(.white).frame(width: thumb, height: thumb)
                        .offset(x: max(0, g.size.width * fill - thumb / 2))
                }
                .frame(maxHeight: .infinity)
        }
        .frame(height: thumb)
    }
}

#Preview { AppleMusicPlayer() }
