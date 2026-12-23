#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

/// Ordered (Bayer 4x4) dither: dark areas become white paper, mid tones become grey dots.
/// `amt` blends from the original colours (0) to the dithered look (1).
[[ stitchable ]] half4 ditherEffect(float2 pos, half4 color, float cell, float amt) {
    const float bayer[16] = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
    int2 p = int2(floor(pos / cell)) & 3;
    float threshold = (bayer[p.y * 4 + p.x] + 0.5) / 16.0;
    float lum = dot(float3(color.rgb), float3(0.299, 0.587, 0.114));
    float density = clamp(1.0 - abs(lum - 0.4) / 0.4, 0.0, 1.0);   // peaks at mid tones
    half4 dithered = density > threshold ? half4(0.42h, 0.42h, 0.42h, 1.0h) : half4(1.0h);
    return mix(color, dithered, half(amt));
}
