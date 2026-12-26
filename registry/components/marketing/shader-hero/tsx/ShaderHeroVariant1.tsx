'use client'

/*
 * Shader hero: a fragment shader draws flowing liquid noise behind real, selectable HTML. The pointer bends
 * the flow and carries a soft light; a click or tap sends one ripple. Plain WebGL, no library. Rendering
 * stops while the hero is off screen or the tab is hidden, and the static gradient stays for reduced motion
 * or when WebGL is missing.
 */
import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'

export type ShaderHeroLink = { label: string; href: string }

/** base, deep, mid, glow and sheen colors as sRGB 0..1 triplets, then film grain strength. */
export type ShaderHeroPalette = {
  base: [number, number, number]
  deep: [number, number, number]
  mid: [number, number, number]
  glow: [number, number, number]
  sheen: [number, number, number]
  grain: number
}

export type ShaderHeroVariant1Props = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  brand?: string
  /** Mark shown before the brand name. */
  logo?: ReactNode
  navLinks?: ShaderHeroLink[]
  signIn?: ShaderHeroLink
  eyebrow?: ReactNode
  headline?: ReactNode
  subheadline?: ReactNode
  primaryCta?: ShaderHeroLink
  secondaryCta?: ShaderHeroLink
  footnote?: ReactNode
  /** Shader colors on light surfaces. */
  lightPalette?: ShaderHeroPalette
  /** Shader colors when the hero sits inside a `.dark` ancestor. */
  darkPalette?: ShaderHeroPalette
  /** Device pixel ratio cap. */
  maxPixelRatio?: number
}

export const DEFAULT_NAV_LINKS: ShaderHeroLink[] = [
  { label: 'Product', href: '#' },
  { label: 'Connectors', href: '#' },
  { label: 'Pricing', href: '#' },
  { label: 'Changelog', href: '#' },
]

export const LIGHT_PALETTE: ShaderHeroPalette = {
  base: [0.985, 0.975, 1.0],
  deep: [0.86, 0.85, 1.0],
  mid: [0.77, 0.7, 0.99],
  glow: [0.98, 0.78, 0.96],
  sheen: [1.0, 1.0, 1.0],
  grain: 0.016,
}

export const DARK_PALETTE: ShaderHeroPalette = {
  base: [0.03, 0.018, 0.08],
  deep: [0.11, 0.08, 0.4],
  mid: [0.44, 0.2, 0.88],
  glow: [0.93, 0.42, 0.86],
  sheen: [0.5, 0.45, 0.7],
  grain: 0.03,
}

const MAX_PIXELS = 1800000 // the flow is soft, so very large heroes render below native size

const VERTEX = 'attribute vec2 aPosition; void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }'

const FRAGMENT = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uResolution; uniform float uTime; uniform vec3 uPointer; uniform vec3 uRipple;
uniform vec3 uBase; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uGlow; uniform vec3 uSheen; uniform float uGrain;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 45758.5453); }
// Gradient noise whose gradients turn slowly, so the field churns in place instead of sliding
vec2 gradient(vec2 cell) { float angle = 6.2831853 * hash(cell) + uTime * 0.22; return vec2(cos(angle), sin(angle)); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(gradient(i), f); float b = dot(gradient(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(gradient(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)); float d = dot(gradient(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float sum = 0.0; float amplitude = 0.5;
  for (int octave = 0; octave < 4; octave++) { sum += amplitude * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; amplitude *= 0.42; }
  return sum;
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  vec2 fromPointer = uv - uPointer.xy; float pointerDistance = length(fromPointer);
  // The pointer pulls the fluid toward itself like a shallow lens
  vec2 p = uv - fromPointer * 0.22 * exp(-pointerDistance * pointerDistance * 7.0) * uPointer.z;
  // One expanding ring per click
  if (uRipple.z >= 0.0) {
    vec2 fromRipple = uv - uRipple.xy; float ring = length(fromRipple) - uRipple.z * 0.75;
    p += normalize(fromRipple + 0.0001) * exp(-ring * ring * 90.0) * exp(-uRipple.z * 1.5) * 0.05;
  }
  float t = uTime * 0.045;
  vec2 q = vec2(fbm(p * 0.8 + vec2(0.0, t)), fbm(p * 0.8 + vec2(5.2, 1.7 - t * 0.8)));
  vec2 r = vec2(fbm(p * 0.9 + 1.5 * q + vec2(1.7, 9.2) + t * 0.6), fbm(p * 0.9 + 1.5 * q + vec2(8.3, 2.8) - t * 0.5));
  float field = fbm(p * 0.75 + 1.7 * r);
  float height = clamp(field * 1.5 + 0.5, 0.0, 1.0);
  vec3 color = mix(uBase, uDeep, smoothstep(0.18, 0.5, height + 0.35 * q.y));
  color = mix(color, uMid, smoothstep(0.42, 0.78, height + 0.3 * r.x));
  color = mix(color, uGlow, smoothstep(0.62, 1.0, height + 0.55 * r.y) * 0.85);
  // Screen-space slope of the field stands in for a surface normal, lit from the pointer
  vec2 slope = vec2(dFdx(field), dFdy(field)) * uResolution.y * 0.16;
  vec3 normal = normalize(vec3(-slope, 1.0));
  vec3 light = normalize(vec3(uPointer.xy - uv, 0.42));
  float specular = pow(max(dot(normal, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 18.0);
  color += uSheen * specular * (0.05 + 0.2 * uPointer.z);
  color = mix(color, uGlow, exp(-pointerDistance * pointerDistance * 5.5) * 0.16 * uPointer.z);
  color = mix(color, uBase, smoothstep(0.55, 1.25, length(uv * vec2(0.6, 1.0))) * 0.5);
  color += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * uGrain;
  gl_FragColor = vec4(color, 1.0);
}`

const UNIFORM_NAMES = ['uResolution', 'uTime', 'uPointer', 'uRipple', 'uBase', 'uDeep', 'uMid', 'uGlow', 'uSheen', 'uGrain'] as const

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none'
const glass = 'border border-gray-950/15 bg-white/50 text-gray-950 backdrop-blur-md hover:bg-white/80 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20'

const defaultLogo = (
  <svg className="size-5 text-violet-700 dark:text-violet-300" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M2 7c2.7 0 2.7 2 5.3 2s2.7-2 5.4-2 2.6 2 5.3 2M2 13c2.7 0 2.7 2 5.3 2s2.7-2 5.4-2 2.6 2 5.3 2" />
  </svg>
)

/** Starts the shader on `canvas` and returns a cleanup function, or undefined when it cannot run. */
function startShader(hero: HTMLElement, canvas: HTMLCanvasElement, palettes: { light: ShaderHeroPalette; dark: ShaderHeroPalette }, maxPixelRatio: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return undefined
  }
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
  if (!gl || !gl.getExtension('OES_standard_derivatives')) {
    return undefined
  }

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)
    if (!shader) {
      return null
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null
  }
  const vertexShader = compile(gl.VERTEX_SHADER, VERTEX)
  const fragmentShader = compile(gl.FRAGMENT_SHADER, FRAGMENT)
  const program = gl.createProgram()
  if (!vertexShader || !fragmentShader || !program) {
    return undefined
  }
  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return undefined
  }
  gl.useProgram(program)

  // One oversized triangle covers the viewport
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'aPosition')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const uniforms = Object.fromEntries(UNIFORM_NAMES.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    (typeof UNIFORM_NAMES)[number],
    WebGLUniformLocation | null
  >

  const applyPalette = () => {
    const palette = hero.closest('.dark') ? palettes.dark : palettes.light
    gl.uniform3fv(uniforms.uBase, palette.base)
    gl.uniform3fv(uniforms.uDeep, palette.deep)
    gl.uniform3fv(uniforms.uMid, palette.mid)
    gl.uniform3fv(uniforms.uGlow, palette.glow)
    gl.uniform3fv(uniforms.uSheen, palette.sheen)
    gl.uniform1f(uniforms.uGrain, palette.grain)
  }

  const resize = () => {
    const box = hero.getBoundingClientRect()
    let scale = Math.min(window.devicePixelRatio || 1, maxPixelRatio)
    scale = Math.min(scale, Math.sqrt(MAX_PIXELS / Math.max(1, box.width * box.height)))
    canvas.width = Math.max(1, Math.round(box.width * scale))
    canvas.height = Math.max(1, Math.round(box.height * scale))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height)
  }

  // Pointer in shader space: origin at the centre, y up, one unit = hero height
  const pointer = { x: 0, y: 0, strength: 0 }
  const target = { x: 0, y: 0, active: false }
  const ripple = { x: 0, y: 0, startedAt: -1 }
  let clock = 0
  let lastFrame = 0
  let frame = 0
  let isOnScreen = true

  const toShaderSpace = (event: PointerEvent) => {
    const box = hero.getBoundingClientRect()
    return {
      x: (event.clientX - box.left - box.width / 2) / box.height,
      y: (box.height / 2 - (event.clientY - box.top)) / box.height,
    }
  }
  const onPointerMove = (event: PointerEvent) => {
    const point = toShaderSpace(event)
    target.x = point.x
    target.y = point.y
    target.active = true
  }
  const onPointerLeave = () => {
    target.active = false
  }
  const onPointerDown = (event: PointerEvent) => {
    const point = toShaderSpace(event)
    ripple.x = point.x
    ripple.y = point.y
    ripple.startedAt = clock
  }

  const draw = (now: number) => {
    frame = 0
    const delta = Math.min(0.05, (now - (lastFrame || now)) / 1000)
    lastFrame = now
    clock += delta

    // With no pointer over the hero, the light drifts on its own slow loop
    const goalX = target.active ? target.x : Math.sin(clock * 0.23) * 0.55
    const goalY = target.active ? target.y : Math.cos(clock * 0.31) * 0.22
    const ease = 1 - Math.exp(-delta * 4.5)
    pointer.x += (goalX - pointer.x) * ease
    pointer.y += (goalY - pointer.y) * ease
    pointer.strength += ((target.active ? 1 : 0.45) - pointer.strength) * ease

    const rippleAge = ripple.startedAt < 0 ? -1 : clock - ripple.startedAt
    if (rippleAge > 4) {
      ripple.startedAt = -1
    }

    gl.uniform1f(uniforms.uTime, clock)
    gl.uniform3f(uniforms.uPointer, pointer.x, pointer.y, pointer.strength)
    gl.uniform3f(uniforms.uRipple, ripple.x, ripple.y, rippleAge)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.style.opacity = '1'
    schedule()
  }
  const schedule = () => {
    if (!frame && isOnScreen && !document.hidden) {
      frame = requestAnimationFrame(draw)
    }
  }
  const pause = () => {
    cancelAnimationFrame(frame)
    frame = 0
    lastFrame = 0
  }
  const onVisibilityChange = () => {
    if (document.hidden) {
      pause()
    } else {
      schedule()
    }
  }
  const onContextLost = (event: Event) => {
    event.preventDefault()
    pause()
    canvas.style.opacity = '0'
  }

  const intersectionObserver = new IntersectionObserver((entries) => {
    isOnScreen = entries[0].isIntersecting
    if (isOnScreen) {
      schedule()
    } else {
      pause()
    }
  })
  intersectionObserver.observe(hero)
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(hero)
  const themeObserver = new MutationObserver(applyPalette)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  hero.addEventListener('pointermove', onPointerMove)
  hero.addEventListener('pointerleave', onPointerLeave)
  hero.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('visibilitychange', onVisibilityChange)
  canvas.addEventListener('webglcontextlost', onContextLost)

  applyPalette()
  resize()
  schedule()

  return () => {
    pause()
    intersectionObserver.disconnect()
    resizeObserver.disconnect()
    themeObserver.disconnect()
    hero.removeEventListener('pointermove', onPointerMove)
    hero.removeEventListener('pointerleave', onPointerLeave)
    hero.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    gl.deleteProgram(program)
    gl.deleteShader(vertexShader)
    gl.deleteShader(fragmentShader)
    canvas.style.opacity = '0'
  }
}

export function ShaderHeroVariant1({
  brand = 'Tidewater',
  logo = defaultLogo,
  navLinks = DEFAULT_NAV_LINKS,
  signIn = { label: 'Sign in', href: '#' },
  eyebrow = 'Streams 2.0 · sub-second sync is live',
  headline = 'Every event, the moment it happens.',
  subheadline = 'Tidewater streams product data into your warehouse in under a second, so dashboards, alerts and models all read from the same live picture.',
  primaryCta = { label: 'Start streaming free', href: '#' },
  secondaryCta = { label: 'Read the docs', href: '#' },
  footnote = 'Free up to 5 million events a month. No card needed.',
  lightPalette = LIGHT_PALETTE,
  darkPalette = DARK_PALETTE,
  maxPixelRatio = 2,
  className = '',
  ...props
}: ShaderHeroVariant1Props) {
  const heroReference = useRef<HTMLElement>(null)
  const canvasReference = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const hero = heroReference.current
    const canvas = canvasReference.current
    if (!hero || !canvas) {
      return undefined
    }
    return startShader(hero, canvas, { light: lightPalette, dark: darkPalette }, maxPixelRatio)
  }, [lightPalette, darkPalette, maxPixelRatio])

  return (
    <section
      ref={heroReference}
      className={`relative isolate flex min-h-[680px] flex-col overflow-hidden bg-violet-50 text-gray-950 dark:bg-[#0a0618] dark:text-white ${className}`}
      {...props}
    >
      {/* Static gradient: shown until the first shader frame, and kept for reduced motion or when WebGL is missing */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[radial-gradient(70%_60%_at_18%_12%,#c4b5fd_0%,transparent_62%),radial-gradient(60%_70%_at_88%_30%,#f5d0fe_0%,transparent_60%),radial-gradient(80%_60%_at_60%_105%,#a5b4fc_0%,transparent_65%),linear-gradient(180deg,#faf8ff,#ede9fe)] dark:bg-[radial-gradient(70%_60%_at_18%_12%,#5b21b6_0%,transparent_62%),radial-gradient(55%_65%_at_90%_28%,#86198f_0%,transparent_60%),radial-gradient(80%_60%_at_60%_108%,#3730a3_0%,transparent_65%),linear-gradient(180deg,#0a0618,#120a2a)]"
      />
      <canvas
        ref={canvasReference}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 -z-10 size-full transition-opacity duration-700"
      />
      {/* Scrim behind the copy keeps text at AA contrast over the brightest part of the flow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(58%_52%_at_50%_54%,rgb(255_255_255/0.62)_0%,rgb(255_255_255/0.3)_55%,transparent_100%)] dark:bg-[radial-gradient(78%_56%_at_50%_54%,rgb(10_6_24/0.78)_0%,rgb(10_6_24/0.56)_60%,transparent_100%),linear-gradient(180deg,rgb(10_6_24/0.6)_0%,transparent_20%)]"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 pt-5 sm:px-8 sm:pt-6">
        <a href="#" className={`flex items-center gap-2 rounded-md text-[15px] font-semibold tracking-tight focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-950 ${ring}`}>
          {logo}
          {brand}
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium text-gray-800 sm:flex dark:text-white">
          {navLinks.map((link) => (
            <a key={link.label} href={link.href} className={`rounded-sm hover:text-gray-950 dark:hover:text-white ${ring}`}>
              {link.label}
            </a>
          ))}
        </nav>
        <a href={signIn.href} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${glass} ${ring}`}>
          {signIn.label}
        </a>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pt-14 pb-24 text-center sm:px-8">
        <p className="inline-flex items-center gap-2 rounded-full border border-gray-950/10 bg-white/60 py-1 pr-3.5 pl-2.5 text-[13px] font-medium text-gray-900 backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-gray-100">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inline-flex size-full rounded-full bg-violet-500 opacity-60 motion-safe:animate-ping dark:bg-violet-300" />
            <span className="relative inline-flex size-2 rounded-full bg-violet-600 dark:bg-violet-300" />
          </span>
          {eyebrow}
        </p>
        <h1 className="mt-6 text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">{headline}</h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-pretty text-gray-800 sm:text-lg dark:text-gray-100">{subheadline}</p>
        <div className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <a
            href={primaryCta.href}
            className={`inline-flex h-12 w-full items-center justify-center rounded-full bg-gray-950 px-6 text-[15px] font-semibold text-white shadow-lg shadow-violet-950/20 transition-transform hover:-translate-y-0.5 focus-visible:ring-offset-2 motion-reduce:transition-none sm:w-auto dark:bg-white dark:text-gray-950 dark:shadow-black/40 dark:focus-visible:ring-violet-300 dark:focus-visible:ring-offset-gray-950 ${ring}`}
          >
            {primaryCta.label}
          </a>
          <a
            href={secondaryCta.href}
            className={`group inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-full px-6 text-[15px] font-semibold focus-visible:ring-offset-2 sm:w-auto dark:focus-visible:ring-violet-300 dark:focus-visible:ring-offset-gray-950 ${glass} ${ring}`}
          >
            {secondaryCta.label}
            <svg className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3.5 8h9M8.5 4l4 4-4 4" />
            </svg>
          </a>
        </div>
        {footnote ? <p className="mt-6 text-[13px] text-gray-700 dark:text-gray-100">{footnote}</p> : null}
      </div>
    </section>
  )
}
