#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

/// Dan Kuntz's finger-warp shader, ported as-is. `l` is the touch point, `v` the drag velocity.
/// Pixels near the finger are sampled along -v (strongest at the finger, squared falloff over 190 pt),
/// 10 times with the red, green and blue channels offset from each other: that gives the smear and the colour fringes.
[[ stitchable ]] half4 fingerWarp(float2 p, SwiftUI::Layer a, float2 l, float2 v) {
    float2 m = -v * pow(clamp(1 - length(l - p) / 190, 0., 1.), 2) * 1.5;
    half3 c = 0;
    for (float i = 0; i < 10; i++) {
        float s = .175 + .005 * i;
        c += half3(a.sample(p + s * m).r, a.sample(p + (s + .025) * m).g, a.sample(p + (s + .05) * m).b);
    }
    return half4(c / 10, 1);
}
