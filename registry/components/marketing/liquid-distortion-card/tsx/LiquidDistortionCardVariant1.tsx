'use client'

/*
 * Liquid distortion card: each card's surface gets a small WebGL canvas that draws its artwork (generated
 * in the shader, or a photo) through a water surface. The pointer presses a lens into it and leaves a trail
 * of expanding rings; once it leaves, the rings die out and drawing stops. Plain WebGL, no library. The
 * label, title and copy are real DOM on top. A CSS gradient stays for reduced motion or when WebGL is missing.
 */
import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'

type Rgb = [number, number, number]

export type LiquidArtwork = {
  /** Shadow, body and highlight colors as sRGB 0..1 triplets. */
  shadow: Rgb
  body: Rgb
  highlight: Rgb
  pattern: 'lines' | 'dots' | 'rings'
  /** Tailwind background classes for the static fallback; keep them close to the colors above. */
  fallbackClassName: string
}

export type LiquidSurfaceProps = HTMLAttributes<HTMLDivElement> & {
  artwork?: LiquidArtwork
  /** Photo to refract instead of the generated artwork. It must allow cross-origin use if hosted elsewhere. */
  imageSrc?: string
  /** Device pixel ratio cap. */
  maxPixelRatio?: number
  children?: ReactNode
}

export type LiquidCard = {
  label: string
  title: string
  body: string
  linkLabel: string
  href: string
  artwork?: LiquidArtwork
  imageSrc?: string
}

export type LiquidDistortionCardVariant1Props = {
  cards?: LiquidCard[]
  className?: string
}

export const LIQUID_ARTWORKS: LiquidArtwork[] = [
  {
    shadow: [0.3, 0.11, 0.58],
    body: [0.55, 0.36, 0.96],
    highlight: [0.94, 0.67, 0.99],
    pattern: 'lines',
    fallbackClassName: 'bg-[radial-gradient(55%_65%_at_78%_18%,#f0abfc_0%,transparent_70%),linear-gradient(200deg,#8b5cf6_0%,#4c1d95_85%)]',
  },
  {
    shadow: [0.19, 0.18, 0.51],
    body: [0.49, 0.23, 0.93],
    highlight: [0.65, 0.71, 0.99],
    pattern: 'dots',
    fallbackClassName: 'bg-[radial-gradient(55%_65%_at_78%_18%,#a5b4fc_0%,transparent_70%),linear-gradient(200deg,#7c3aed_0%,#312e81_85%)]',
  },
  {
    shadow: [0.12, 0.11, 0.29],
    body: [0.43, 0.16, 0.85],
    highlight: [0.91, 0.47, 0.98],
    pattern: 'rings',
    fallbackClassName: 'bg-[radial-gradient(55%_65%_at_78%_18%,#e879f9_0%,transparent_70%),linear-gradient(200deg,#6d28d9_0%,#1e1b4b_85%)]',
  },
]

export const DEFAULT_CARDS: LiquidCard[] = [
  { label: 'Realtime', title: 'Live sync', body: 'Edits land on every open screen in under 80 ms, with cursors and selections that never fight each other.', linkLabel: 'See how sync works', href: '#', artwork: LIQUID_ARTWORKS[0] },
  { label: 'History', title: 'Version rewind', body: 'Scrub back through 90 days of changes and restore any moment, down to a single keystroke.', linkLabel: 'Browse a sample timeline', href: '#', artwork: LIQUID_ARTWORKS[1] },
  { label: 'Security', title: 'Private rooms', body: 'End-to-end encrypted spaces for work that is not ready yet. Invite by name, revoke in one click.', linkLabel: 'Read the security notes', href: '#', artwork: LIQUID_ARTWORKS[2] },
]

const DROPS = 8
const DROP_LIFE = 2.6 // seconds a ring lasts
const PATTERNS = { lines: 0, dots: 1, rings: 2 }

const VERTEX = 'attribute vec2 aPosition; void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }'

const FRAGMENT = `precision highp float;
uniform vec2 uResolution; uniform float uTime; uniform vec3 uPointer; uniform vec3 uDrops[${DROPS}];
uniform vec3 uShadow; uniform vec3 uBody; uniform vec3 uHighlight; uniform float uPattern;
uniform sampler2D uImage; uniform float uImageAspect;
vec3 artwork(vec2 uv) {
  float aspect = uResolution.x / uResolution.y;
  if (uImageAspect > 0.0) {
    // Cover-fit the image, like object-fit: cover
    vec2 scale = aspect > uImageAspect ? vec2(1.0, uImageAspect / aspect) : vec2(aspect / uImageAspect, 1.0);
    return texture2D(uImage, clamp((uv - 0.5) * scale + 0.5, 0.0, 1.0)).rgb;
  }
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec3 color = mix(uShadow, uBody, smoothstep(0.0, 1.0, uv.y * 0.75 + uv.x * 0.35));
  color = mix(color, uHighlight, smoothstep(0.62, 0.0, length(p - vec2(aspect * 0.78, 0.84))) * 0.9);
  color = mix(color, uBody * 1.15, smoothstep(0.5, 0.0, length(p - vec2(aspect * 0.1, 0.05))) * 0.6);
  float mark;
  if (uPattern < 0.5) { mark = smoothstep(0.42, 0.5, abs(fract(uv.y * 16.0 + sin(uv.x * 5.0) * 1.1) - 0.5)); }
  else if (uPattern < 1.5) { mark = smoothstep(0.17, 0.11, length(fract(p * 12.0) - 0.5)); }
  else { mark = smoothstep(0.42, 0.5, abs(fract(length(p - vec2(aspect * 0.78, 0.84)) * 11.0) - 0.5)); }
  return color + mark * 0.13;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 shift = vec2(0.0); float crest = 0.0;
  // Each drop is a ring that widens and fades
  for (int index = 0; index < ${DROPS}; index++) {
    vec3 drop = uDrops[index]; float age = uTime - drop.z;
    if (drop.z < 0.0 || age > ${DROP_LIFE.toFixed(1)}) { continue; }
    vec2 away = p - vec2(drop.x * aspect, drop.y); float edge = length(away) - age * 0.5;
    float wave = sin(edge * 34.0) * exp(-edge * edge * 60.0) * exp(-age * 1.9);
    shift += normalize(away + 0.0001) * wave; crest += wave;
  }
  // The pointer itself presses a shallow lens into the surface
  vec2 fromPointer = p - vec2(uPointer.x * aspect, uPointer.y);
  float lens = exp(-dot(fromPointer, fromPointer) * 20.0) * uPointer.z;
  vec2 offset = shift * 0.02 - fromPointer * lens * 0.42;
  offset.x /= aspect;
  // Red, green and blue bend by slightly different amounts, like light through water
  vec3 color = vec3(artwork(uv + offset * 1.3).r, artwork(uv + offset).g, artwork(uv + offset * 0.7).b);
  color += max(crest, 0.0) * 0.2 + lens * 0.05;
  gl_FragColor = vec4(color, 1.0);
}`

/** Starts the water surface on `canvas` and returns a cleanup function, or undefined when it cannot run. */
function startLiquid(surface: HTMLElement, canvas: HTMLCanvasElement, artwork: LiquidArtwork, imageSrc: string | undefined, maxPixelRatio: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return undefined
  }
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  if (!gl) {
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
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'aPosition')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const locations = new Map<string, WebGLUniformLocation | null>()
  const uniform = (name: string) => {
    if (!locations.has(name)) {
      locations.set(name, gl.getUniformLocation(program, name))
    }
    return locations.get(name) ?? null
  }

  gl.uniform3fv(uniform('uShadow'), artwork.shadow)
  gl.uniform3fv(uniform('uBody'), artwork.body)
  gl.uniform3fv(uniform('uHighlight'), artwork.highlight)
  gl.uniform1f(uniform('uPattern'), PATTERNS[artwork.pattern])
  gl.uniform1f(uniform('uImageAspect'), 0)

  const drops = new Float32Array(DROPS * 3).fill(-1)
  let nextDrop = 0
  let lastDrop = { x: -1, y: -1, time: -1 }
  const pointer = { x: 0.5, y: 0.5, strength: 0 }
  const target = { x: 0.5, y: 0.5, strength: 0 }
  let clock = 0
  let lastFrame = 0
  let frame = 0
  let stopped = false

  const draw = (now: number) => {
    frame = 0
    const delta = Math.min(0.05, (now - (lastFrame || now)) / 1000)
    lastFrame = now
    clock += delta
    const ease = 1 - Math.exp(-delta * 9)
    pointer.x += (target.x - pointer.x) * ease
    pointer.y += (target.y - pointer.y) * ease
    pointer.strength += (target.strength - pointer.strength) * (1 - Math.exp(-delta * 5))
    gl.uniform1f(uniform('uTime'), clock)
    gl.uniform3f(uniform('uPointer'), pointer.x, pointer.y, pointer.strength)
    gl.uniform3fv(uniform('uDrops[0]'), drops)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.style.opacity = '1'
    // Keep drawing only while something is still moving
    if (target.strength > 0 || pointer.strength > 0.004 || clock - lastDrop.time < DROP_LIFE) {
      schedule()
    } else {
      lastFrame = 0
    }
  }
  const schedule = () => {
    if (!frame && !stopped && !document.hidden) {
      frame = requestAnimationFrame(draw)
    }
  }
  const addDrop = (x: number, y: number) => {
    drops[nextDrop * 3] = x
    drops[nextDrop * 3 + 1] = y
    drops[nextDrop * 3 + 2] = clock
    nextDrop = (nextDrop + 1) % DROPS
    lastDrop = { x, y, time: clock }
  }
  const locate = (event: PointerEvent) => {
    const box = surface.getBoundingClientRect()
    return { x: (event.clientX - box.left) / box.width, y: 1 - (event.clientY - box.top) / box.height }
  }
  const onPointerMove = (event: PointerEvent) => {
    const point = locate(event)
    if (!target.strength) {
      pointer.x = point.x
      pointer.y = point.y
    }
    target.x = point.x
    target.y = point.y
    target.strength = 1
    // A new ring every so often along the pointer's path
    const moved = Math.abs(point.x - lastDrop.x) + Math.abs(point.y - lastDrop.y)
    if (moved > 0.16 || (moved > 0.03 && clock - lastDrop.time > 0.22)) {
      addDrop(point.x, point.y)
    }
    schedule()
  }
  const onPointerDown = (event: PointerEvent) => {
    const point = locate(event)
    addDrop(point.x, point.y)
    schedule()
  }
  const onPointerLeave = () => {
    target.strength = 0
    schedule()
  }
  const onVisibilityChange = () => {
    if (!document.hidden && (target.strength || clock - lastDrop.time < DROP_LIFE)) {
      schedule()
    }
  }
  const onContextLost = (event: Event) => {
    event.preventDefault()
    cancelAnimationFrame(frame)
    canvas.style.opacity = '0'
  }
  const resize = () => {
    const box = surface.getBoundingClientRect()
    const scale = Math.min(window.devicePixelRatio || 1, maxPixelRatio)
    canvas.width = Math.max(1, Math.round(box.width * scale))
    canvas.height = Math.max(1, Math.round(box.height * scale))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uniform('uResolution'), canvas.width, canvas.height)
    schedule()
  }

  // Optional photo instead of the generated artwork
  const image = imageSrc ? new Image() : null
  if (image && imageSrc) {
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      if (stopped) {
        return
      }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.uniform1f(uniform('uImageAspect'), image.naturalWidth / image.naturalHeight)
      schedule()
    }
    image.src = imageSrc
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(surface)
  surface.addEventListener('pointermove', onPointerMove)
  surface.addEventListener('pointerdown', onPointerDown)
  surface.addEventListener('pointerleave', onPointerLeave)
  document.addEventListener('visibilitychange', onVisibilityChange)
  canvas.addEventListener('webglcontextlost', onContextLost)
  resize()

  return () => {
    stopped = true
    cancelAnimationFrame(frame)
    resizeObserver.disconnect()
    surface.removeEventListener('pointermove', onPointerMove)
    surface.removeEventListener('pointerdown', onPointerDown)
    surface.removeEventListener('pointerleave', onPointerLeave)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    if (image) {
      image.onload = null
    }
    gl.deleteProgram(program)
    gl.deleteShader(vertexShader)
    gl.deleteShader(fragmentShader)
    canvas.style.opacity = '0'
  }
}

/** A surface that refracts its artwork under the pointer. Children render on top as ordinary DOM. */
export function LiquidSurface({ artwork = LIQUID_ARTWORKS[0], imageSrc, maxPixelRatio = 2, className = '', children, ...props }: LiquidSurfaceProps) {
  const surfaceReference = useRef<HTMLDivElement>(null)
  const canvasReference = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const surface = surfaceReference.current
    const canvas = canvasReference.current
    if (!surface || !canvas) {
      return undefined
    }
    return startLiquid(surface, canvas, artwork, imageSrc, maxPixelRatio)
  }, [artwork, imageSrc, maxPixelRatio])

  return (
    <div ref={surfaceReference} className={`relative isolate overflow-hidden ${artwork.fallbackClassName} ${className}`} {...props}>
      {/* A CSS gradient (or the photo) first, then a canvas that refracts the same artwork under the pointer */}
      {imageSrc ? <img src={imageSrc} alt="" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
      <canvas ref={canvasReference} aria-hidden="true" style={{ opacity: 0 }} className="pointer-events-none absolute inset-0 -z-10 size-full transition-opacity duration-500" />
      {children}
    </div>
  )
}

export function LiquidDistortionCardVariant1({ cards = DEFAULT_CARDS, className = '' }: LiquidDistortionCardVariant1Props) {
  return (
    <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {cards.map((card, index) => {
        // An odd last card spans the two-column tablet row
        const isWide = index === cards.length - 1 && cards.length % 2 === 1
        return (
          <article
            key={card.title}
            className={`flex flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${isWide ? 'sm:col-span-2 lg:col-span-1' : ''}`}
          >
            <LiquidSurface
              artwork={card.artwork ?? LIQUID_ARTWORKS[index % LIQUID_ARTWORKS.length]}
              imageSrc={card.imageSrc}
              className={isWide ? 'aspect-[4/3] sm:aspect-[8/3] lg:aspect-[4/3]' : 'aspect-[4/3]'}
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-violet-950/70 via-violet-950/10 to-transparent" />
              <p className="absolute top-4 left-4 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">{card.label}</p>
              <h3 className="absolute inset-x-5 bottom-4 text-2xl font-semibold tracking-tight text-white">{card.title}</h3>
            </LiquidSurface>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">{card.body}</p>
              <a
                href={card.href}
                className="group mt-4 inline-flex items-center gap-1.5 self-start rounded-sm text-sm font-semibold text-violet-700 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:text-violet-300 dark:focus-visible:ring-offset-gray-900"
              >
                {card.linkLabel}
                <svg className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 8h9M8.5 4l4 4-4 4" />
                </svg>
              </a>
            </div>
          </article>
        )
      })}
    </div>
  )
}
