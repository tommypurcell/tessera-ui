#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

/// Marathon-style loading spinner (after @DubThinkDev): a 29x29 grid of rounded dots, every pixel computed here.
/// A grey pixel creature morphs butterfly -> dust -> capsule -> moth -> butterfly with a lime wave at each change.

constant constexpr int N = 29;
constant constexpr float kCycle = 10.0;
constant constexpr float kReach = 15.0;   // radius the wave must cover
constant constexpr float kTrail = 4.0;    // how long lime lingers behind the wave front (in cells)

// Each row is a bitmask of "distance from the centre column" (bit d = cells at +-d are on).
constant uint kCapsule[29] = {0, 0, 0, 0, 0, 0, 1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1, 0, 0, 0, 0, 0, 0};
constant uint kMoth[29] = {0, 0, 0, 0, 0, 0, 3, 3, 15, 271, 159, 95, 63, 31, 31, 15, 15, 7, 7, 3, 3, 1, 0, 0, 0, 0, 0, 0, 0};

static float hash21(float2 p) {
    p = fract(p * float2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

static float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }

/// 0 = empty, 1 = capsule, 2 = moth, 3 = butterfly (variant v).
static bool shapeOn(int id, int cx, int cy, int v) {
    float dx = abs(float(cx - 14)), dy = float(cy - 14);
    if (id == 1) return (kCapsule[cy] >> uint(dx)) & 1u;
    if (id == 2) return (kMoth[cy] >> uint(dx)) & 1u;
    if (id != 3) return false;
    float fv = float(v);
    bool body = dx <= 1.0 && dy >= -6.0 && dy <= 7.0 && !(dx == 1.0 && dy < -4.0);
    bool antenna = dy >= -10.0 && dy <= -8.0 && dx == -dy - 6.0;
    float up = length(float2((dx - 5.5) / (5.5 + 0.6 * fv), (dy + 3.0) / 5.0));
    float lo = length(float2((dx - 4.0) / 3.8, (dy - 4.5) / (4.5 + 0.5 * fv)));
    float hole = hash21(float2(dx, dy) + fv * 7.0);
    bool upper = dx >= 2.0 && up < 1.0 && (up > 0.55 || hole > 0.45);
    bool lower = dx >= 2.0 && lo < 1.0 && (lo > 0.5 || hole > 0.55);
    bool legs = v == 2 && dy >= 9.0 && dy <= 11.0 && (dx == 3.0 || dx == 6.0);
    return body || antenna || upper || lower || legs;
}

/// What a cell looks like: x = on (0/1), y = lime amount (0..1).
static float2 cellState(float t, int cx, int cy) {
    int cyc = int(floor(t / kCycle));
    float s = t - float(cyc) * kCycle;
    int vA = cyc % 3, vB = (cyc + 1) % 3;
    float2 d = float2(cx - 14, cy - 14);
    float r = length(d);
    float h = hash21(float2(cx, cy));

    bool a = false, b = false;
    float front = -9.0;
    float u = 0.0;
    int phase = 0;   // 0 still, 1 morph wave, 2 dissolve
    if (s < 1.3)        { a = b = shapeOn(3, cx, cy, vA); }
    else if (s < 3.4)   { phase = 2; u = (s - 1.3) / 2.1; a = shapeOn(3, cx, cy, vA); }
    else if (s < 5.2)   { phase = 1; u = (s - 3.4) / 1.8; a = false; b = shapeOn(1, cx, cy, 0); }
    else if (s < 6.0)   { a = b = shapeOn(1, cx, cy, 0); }
    else if (s < 7.4)   { phase = 1; u = (s - 6.0) / 1.4; a = shapeOn(1, cx, cy, 0); b = shapeOn(2, cx, cy, 0); }
    else if (s < 8.0)   { a = b = shapeOn(2, cx, cy, 0); }
    else if (s < 9.6)   { phase = 1; u = (s - 8.0) / 1.6; a = shapeOn(2, cx, cy, 0); b = shapeOn(3, cx, cy, vB); }
    else                { a = b = shapeOn(3, cx, cy, vB); }

    if (phase == 0) return float2(a ? 1.0 : 0.0, 0.0);

    if (phase == 1) {
        front = mix(-0.5, kReach + kTrail, ease(u));
        float behind = front - r;
        bool on = behind > 0.0 ? b : a;
        float lime = 0.0;
        if (a || b) {
            if (behind > 0.0) lime = clamp(1.0 - behind / kTrail, 0.0, 1.0);
            else lime = clamp(1.0 + behind / 1.5, 0.0, 1.0) * 0.55;
        }
        return float2(on ? 1.0 : 0.0, lime);
    }

    // dissolve: lime ignites at the centre, then each dot lights up and drops out as the wave passes it
    front = mix(-1.0, kReach + 6.0, ease(u));
    float behind = front - r;
    float life = h * 5.0;
    if (a) {
        if (behind <= 0.0) return float2(1.0, 0.0);
        if (behind < life) return float2(1.0, hash21(float2(cx, cy) + floor(s * 16.0)) > 0.35 ? 1.0 : 0.3);
    }
    // debris: sparse lime sparks fly outward past the wave
    float shell = front - 2.0 - hash21(float2(cx, cy) * 1.7) * 7.0;
    float spark = hash21(float2(cx, cy) + 3.0) < 0.1 ? 1.0 : 0.0;
    float fade = clamp(1.0 - r / (kReach + 6.0), 0.0, 1.0);
    bool live = abs(r - shell) < 0.7 && spark > 0.5 && behind > 0.0 && u < 0.9;
    return float2(0.0, live ? fade : 0.0);
}

[[ stitchable ]] half4 shaderSpinner(float2 pos, half4 color, float2 origin, float pitch, float t) {
    const float3 bg = float3(0.055, 0.058, 0.07);
    const float3 off = float3(0.095, 0.1, 0.12);
    const float3 grey = float3(0.40, 0.41, 0.50);
    const float3 lime = float3(0.78, 1.0, 0.02);

    float2 g = (pos - origin) / pitch;
    if (g.x < 0.0 || g.y < 0.0 || g.x >= float(N) || g.y >= float(N)) return half4(half3(bg), 1.0h);
    int2 c = int2(floor(g));
    float2 uv = fract(g) - 0.5;

    float2 st = cellState(t, c.x, c.y);
    float3 dot3 = st.x > 0.5 ? mix(grey, lime, st.y) : mix(off, lime, st.y);

    float2 q = abs(uv) - float2(0.38 - 0.2);
    float sd = length(max(q, 0.0)) - 0.2;   // rounded square, half-size 0.38
    float aa = 1.0 / max(pitch, 1.0);
    float m = 1.0 - smoothstep(-aa, aa, sd);
    return half4(half3(mix(bg, dot3, m)), 1.0h);
}
