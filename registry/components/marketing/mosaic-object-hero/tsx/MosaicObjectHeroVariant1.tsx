'use client'

/*
 * Mosaic object hero: a rounded cube tiled with glazed and polished tesserae that fly in and assemble, then
 * turn slowly beside the copy. The pointer tilts the object with eased inertia and lifts the tiles under it,
 * a drag spins it, a click sends a pulse through the tiles, and a double-click (or the Explode button) blows
 * the tiles apart and lets them fly back. The studio environment map is built in code,
 * so there is no HDRI to download. Needs `three`. Rendering stops while the hero is off screen or the tab is
 * hidden; reduced motion gets one still frame, and the CSS mosaic stays when WebGL is missing.
 */
import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import * as THREE from 'three'

export type MosaicHeroLink = { label: string; href: string }
export type MosaicHeroStat = { label: string; value: string }

export type MosaicTheme = {
  /** Glazed ceramic tile colors, picked at random per tile. */
  glaze: string[]
  /** Polished metal tile colors. */
  metal: string[]
  /** Body under the tiles, seen in the grout lines. */
  core: string
  /** Emissive color of the core; black for none. */
  glow: string
  /** Wall color of the studio the tiles reflect. */
  room: string
  shadow: string
  shadowOpacity: number
  /** Draw the ground blot as a pool of light instead of a shadow. */
  shadowGlows: boolean
  exposure: number
}

export type MosaicObjectHeroVariant1Props = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  brand?: string
  /** Mark shown before the brand name. */
  logo?: ReactNode
  navLinks?: MosaicHeroLink[]
  signIn?: MosaicHeroLink
  eyebrowTag?: string
  eyebrow?: ReactNode
  headline?: ReactNode
  subheadline?: ReactNode
  primaryCta?: MosaicHeroLink
  secondaryCta?: MosaicHeroLink
  stats?: MosaicHeroStat[]
  /** Caption under the object once WebGL is running. Pass null to hide it. */
  hint?: ReactNode
  /** Label of the button that blows the tiles apart. Pass null to hide it; double-click still works. */
  explodeLabel?: ReactNode
  /** Tiles per cube edge. 5 gives 150 tiles. */
  grid?: number
  /** Idle turn speed in radians per second. */
  idleSpin?: number
  lightTheme?: MosaicTheme
  /** Used when the hero sits inside a `.dark` ancestor. */
  darkTheme?: MosaicTheme
  /** Device pixel ratio cap. */
  maxPixelRatio?: number
}

export const DEFAULT_NAV_LINKS: MosaicHeroLink[] = [
  { label: 'Tokens', href: '#' },
  { label: 'Components', href: '#' },
  { label: 'Docs', href: '#' },
  { label: 'Pricing', href: '#' },
]

export const DEFAULT_STATS: MosaicHeroStat[] = [
  { label: 'Tiles on the cube', value: '150' },
  { label: 'Tile finishes', value: '2' },
  { label: 'Pixel ratio cap', value: '2x' },
]

export const LIGHT_THEME: MosaicTheme = {
  glaze: ['#6d28d9', '#7c3aed', '#7c3aed', '#8b5cf6', '#a78bfa', '#5b21b6', '#6366f1', '#e879f9', '#ede9fe'],
  metal: ['#ede9fe', '#c4b5fd', '#f5d0fe'],
  core: '#2e1065',
  glow: '#000000',
  room: '#7e74b8',
  shadow: '#2e1065',
  shadowOpacity: 0.4,
  shadowGlows: false,
  exposure: 1,
}

export const DARK_THEME: MosaicTheme = {
  glaze: ['#5b21b6', '#6d28d9', '#6d28d9', '#7c3aed', '#8b5cf6', '#4c1d95', '#4338ca', '#c026d3', '#a78bfa'],
  metal: ['#c4b5fd', '#8b5cf6', '#e879f9'],
  core: '#1a0b3d',
  glow: '#6d28d9', // the core glows through the grout lines
  room: '#2a2060',
  shadow: '#6d28d9', // a pool of light instead of a shadow
  shadowOpacity: 0.5,
  shadowGlows: true,
  exposure: 1.1,
}

const ROUNDNESS = 0.68 // 0 = cube, 1 = sphere

type Tile = {
  home: THREE.Vector3
  outward: THREE.Vector3
  direction: THREE.Vector3
  quaternion: THREE.Quaternion
  scale: THREE.Vector3
  isMetal: boolean
  tint: number
  /** Where the tile starts before it flies in. */
  scatter: THREE.Vector3
  tumble: THREE.Quaternion
  delay: number
  /** Resting height above the core, uneven like hand-set tiles. */
  relief: number
  /** Spring position along the outward normal. */
  lift: number
  velocity: number
  mesh: THREE.InstancedMesh
  index: number
}

type MosaicOptions = {
  grid: number
  idleSpin: number
  maxPixelRatio: number
  themes: { light: MosaicTheme; dark: MosaicTheme }
  onLive: () => void
}

/** Builds the scene on `canvas` and returns a cleanup function, or undefined when WebGL is missing. */
function startMosaic(hero: HTMLElement, stage: HTMLElement, canvas: HTMLCanvasElement, options: MosaicOptions) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    return undefined // no WebGL: the CSS mosaic stays
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.maxPixelRatio))
  renderer.toneMapping = THREE.ACESFilmicToneMapping

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50)
  camera.position.set(0, 1.5, 10.4)
  camera.lookAt(0, -0.28, 0)

  // Seeded random so the mosaic is the same on every load
  let seed = 7
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  /* ---- Studio environment: a dim room with five softboxes, baked to a prefiltered cube map ---- */
  const buildEnvironment = (theme: MosaicTheme) => {
    const room = new THREE.Scene()
    const disposables: { dispose: () => void }[] = []
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
      disposables.push(geometry, material)
      const mesh = new THREE.Mesh(geometry, material)
      room.add(mesh)
      return mesh
    }
    add(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: theme.room, side: THREE.BackSide }))
    const softbox = (color: string, power: number, width: number, height: number, x: number, y: number, z: number) => {
      const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide, toneMapped: false })
      const panel = add(new THREE.PlaneGeometry(width, height), material)
      panel.position.set(x, y, z)
      panel.lookAt(0, 0, 0)
    }
    softbox('#ffffff', 9, 12, 12, 2, 16, 6) // key, overhead
    softbox('#c4b5fd', 5, 5, 16, -16, 3, 4) // violet strip, left
    softbox('#f0abfc', 4, 4, 12, 16, -2, 8) // pink kicker, right
    softbox('#ffffff', 2.5, 16, 2.5, 0, -6, 16) // low front strip
    softbox('#818cf8', 3, 10, 6, 0, 4, -18) // indigo rim, behind
    const generator = new THREE.PMREMGenerator(renderer)
    const texture = generator.fromScene(room, 0.03).texture
    generator.dispose()
    disposables.forEach((item) => item.dispose())
    return texture
  }

  /* ---- Geometry: one beveled rounded-square tile, instanced over the faces of a rounded cube ---- */
  const outline = new THREE.Shape()
  const half = 0.43
  const corner = 0.15
  outline.moveTo(-half + corner, -half)
  outline.lineTo(half - corner, -half)
  outline.quadraticCurveTo(half, -half, half, -half + corner)
  outline.lineTo(half, half - corner)
  outline.quadraticCurveTo(half, half, half - corner, half)
  outline.lineTo(-half + corner, half)
  outline.quadraticCurveTo(-half, half, -half, half - corner)
  outline.lineTo(-half, -half + corner)
  outline.quadraticCurveTo(-half, -half, -half + corner, -half)
  const tileGeometry = new THREE.ExtrudeGeometry(outline, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 5, curveSegments: 8 })
  tileGeometry.center()

  const scratch = new THREE.Vector3()
  // Blend a point on the unit cube toward the sphere to round the corners
  const onSurface = (point: THREE.Vector3) => {
    scratch.copy(point).normalize().multiplyScalar(1.32)
    return point.lerp(scratch, ROUNDNESS)
  }

  const glazeMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15 })
  const metalMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.14, metalness: 1, envMapIntensity: 1.25 })
  const object = new THREE.Group() // spins and tilts

  const axes = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]
  const layout: Omit<Tile, 'mesh' | 'index'>[] = []
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [1, -1]) {
      const normal = axes[axis].clone().multiplyScalar(sign)
      const right = axes[(axis + 1) % 3]
      const up = axes[(axis + 2) % 3]
      const at = (u: number, v: number) => onSurface(normal.clone().addScaledVector(right, u).addScaledVector(up, v))
      for (let row = 0; row < options.grid; row++) {
        for (let column = 0; column < options.grid; column++) {
          const u = ((column + 0.5) / options.grid) * 2 - 1
          const v = ((row + 0.5) / options.grid) * 2 - 1
          const step = 1 / options.grid
          const home = at(u, v)
          const tangentU = at(u + step, v).sub(at(u - step, v))
          const tangentV = at(u, v + step).sub(at(u, v - step))
          const outward = new THREE.Vector3().crossVectors(tangentU, tangentV).normalize()
          if (outward.dot(home) < 0) {
            outward.negate()
          }
          const xAxis = tangentU.clone().normalize()
          const yAxis = new THREE.Vector3().crossVectors(outward, xAxis)
          const width = tangentU.length()
          const height = tangentV.length()
          const isMetal = random() < 0.26
          layout.push({
            home,
            outward,
            direction: home.clone().normalize(),
            quaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, outward)),
            scale: new THREE.Vector3(width, height, (width + height) / 2),
            isMetal,
            tint: random(),
            scatter: home.clone().multiplyScalar(1.3 + random() * 0.7).add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.9)),
            tumble: new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)),
            delay: (home.y + 1.5) * 0.3 + random() * 0.5,
            relief: 0.09 + random() * 0.07,
            lift: 0,
            velocity: 0,
          })
        }
      }
    }
  }
  const tiles: Tile[] = []
  const meshes = [false, true].map((isMetal) => {
    const members = layout.filter((tile) => tile.isMetal === isMetal)
    const mesh = new THREE.InstancedMesh(tileGeometry, isMetal ? metalMaterial : glazeMaterial, members.length)
    mesh.frustumCulled = false
    members.forEach((tile, index) => tiles.push({ ...tile, mesh, index }))
    object.add(mesh)
    return mesh
  })

  // The core fills the grout lines between tiles
  const coreGeometry = new THREE.BoxGeometry(2, 2, 2, 14, 14, 14)
  const corePositions = coreGeometry.attributes.position
  for (let index = 0; index < corePositions.count; index++) {
    const point = onSurface(new THREE.Vector3().fromBufferAttribute(corePositions, index)).multiplyScalar(0.965)
    corePositions.setXYZ(index, point.x, point.y, point.z)
  }
  coreGeometry.computeVertexNormals()
  const coreMaterial = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.2 })
  const core = new THREE.Mesh(coreGeometry, coreMaterial)
  object.add(core)

  const rig = new THREE.Group() // fixed three-quarter pose under the spin
  rig.rotation.set(0.5, 0, 0.18)
  rig.add(object)
  scene.add(rig)

  /* ---- Key light and a soft contact shadow (a radial gradient on a ground plane) ---- */
  const sun = new THREE.DirectionalLight('#ffffff', 1.4)
  sun.position.set(2.2, 8, 3.2)
  scene.add(sun)
  const blot = document.createElement('canvas')
  blot.width = blot.height = 128
  const blotContext = blot.getContext('2d')
  if (blotContext) {
    const falloff = blotContext.createRadialGradient(64, 64, 0, 64, 64, 64)
    falloff.addColorStop(0, 'rgb(255 255 255 / 1)')
    falloff.addColorStop(0.45, 'rgb(255 255 255 / 0.5)')
    falloff.addColorStop(1, 'rgb(255 255 255 / 0)')
    blotContext.fillStyle = falloff
    blotContext.fillRect(0, 0, 128, 128)
  }
  const shadowTexture = new THREE.CanvasTexture(blot)
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, toneMapped: false })
  const shadowGeometry = new THREE.PlaneGeometry(4, 4)
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -2.3
  scene.add(shadow)

  const color = new THREE.Color()
  let theme = options.themes.light
  const applyTheme = () => {
    theme = hero.closest('.dark') ? options.themes.dark : options.themes.light
    scene.environment?.dispose()
    scene.environment = buildEnvironment(theme)
    renderer.toneMappingExposure = theme.exposure
    for (const tile of tiles) {
      const palette = tile.isMetal ? theme.metal : theme.glaze
      tile.mesh.setColorAt(tile.index, color.set(palette[Math.floor(tile.tint * palette.length)]))
    }
    meshes.forEach((mesh) => {
      if (mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true
      }
    })
    coreMaterial.color.set(theme.core)
    coreMaterial.emissive.set(theme.glow)
    coreMaterial.emissiveIntensity = 0.4
    shadowMaterial.color.set(theme.shadow)
    shadowMaterial.blending = theme.shadowGlows ? THREE.AdditiveBlending : THREE.NormalBlending
    shadowMaterial.needsUpdate = true
  }

  const resize = () => {
    const box = canvas.getBoundingClientRect()
    renderer.setSize(Math.max(1, box.width), Math.max(1, box.height), false)
    camera.aspect = box.width / Math.max(1, box.height)
    camera.updateProjectionMatrix()
  }

  /* ---- Per-frame tile placement ---- */
  const matrix = new THREE.Matrix4()
  const position = new THREE.Vector3()
  const rotation = new THREE.Quaternion()
  const scale = new THREE.Vector3()
  const hover = new THREE.Vector3() // pointer hit, in the object's own space
  let hoverStrength = 0
  let assembleClock = reducedMotion ? 100 : 0
  let blastClock = -1 // seconds since the explosion started, -1 when there is none

  const placeTiles = (clock: number, delta: number) => {
    for (const tile of tiles) {
      // Spring toward the lift the pointer asks for; clicks add velocity and the spring rings out
      const reach = tile.direction.distanceToSquared(hover)
      const goal = hoverStrength * 0.13 * Math.exp(-reach * 3.5)
      tile.velocity += ((goal - tile.lift) * 140 - tile.velocity * 13) * delta
      tile.lift += tile.velocity * delta
      const swell = Math.sin(clock * 0.9 + tile.home.y * 1.7 + tile.home.x * 1.1) * 0.022

      const progress = Math.min(1, Math.max(0, (assembleClock - tile.delay) / 1.25))
      const eased = 1 - Math.pow(1 - progress, 4)
      position.copy(tile.home).addScaledVector(tile.outward, tile.relief + tile.lift + swell)
      position.lerpVectors(tile.scatter, position, eased)
      rotation.slerpQuaternions(tile.tumble, tile.quaternion, eased)
      scale.copy(tile.scale).multiplyScalar(0.45 + 0.55 * eased)
      if (blastClock >= 0) {
        // Explosion: out fast along the tile's own direction, tumbling, then back from the bottom up
        const since = blastClock - (tile.relief - 0.09) * 1.6
        const out = 1 - Math.pow(1 - Math.min(1, Math.max(0, since / 0.55)), 3)
        const back = Math.min(1, Math.max(0, (since - 1.25 - tile.delay * 0.3) / 1.05))
        const amount = out * (1 - back * back * (3 - 2 * back))
        position.addScaledVector(tile.direction, amount * (0.9 + tile.tint * 1.1))
        rotation.slerp(tile.tumble, amount * 0.85)
      }
      tile.mesh.setMatrixAt(tile.index, matrix.compose(position, rotation, scale))
    }
    meshes.forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true
    })
    // The core grows in with the tiles, so it is never seen alone
    const grown = Math.min(1, Math.max(0, (assembleClock - 0.35) / 1.9))
    core.scale.setScalar(grown * grown * (3 - 2 * grown))
  }

  const cleanups: (() => void)[] = []
  const dispose = () => {
    cleanups.forEach((cleanup) => cleanup())
    scene.environment?.dispose()
    tileGeometry.dispose()
    coreGeometry.dispose()
    shadowGeometry.dispose()
    shadowTexture.dispose()
    ;[glazeMaterial, metalMaterial, coreMaterial, shadowMaterial].forEach((material) => material.dispose())
    meshes.forEach((mesh) => mesh.dispose())
    renderer.dispose()
  }
  const observeTheme = (callback: () => void) => {
    const observer = new MutationObserver(callback)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    cleanups.push(() => observer.disconnect())
  }
  const observeSize = (callback: () => void) => {
    const observer = new ResizeObserver(callback)
    observer.observe(stage)
    cleanups.push(() => observer.disconnect())
  }

  if (reducedMotion) {
    // One still frame of the finished mosaic, redrawn only when the stage resizes
    const still = () => {
      resize()
      placeTiles(0, 0)
      shadowMaterial.opacity = theme.shadowOpacity
      renderer.render(scene, camera)
    }
    applyTheme()
    object.rotation.y = -0.62
    still()
    observeSize(still)
    observeTheme(() => {
      applyTheme()
      still()
    })
    options.onLive()
    return dispose
  }

  /* ---- Pointer: parallax tilt, hover lift, drag to spin, click to pulse, double-click to explode ---- */
  const pointer = new THREE.Vector2() // -1..1 across the hero
  const tilt = new THREE.Vector2()
  const raycaster = new THREE.Raycaster()
  const bounds = new THREE.Sphere(new THREE.Vector3(), 1.62)
  const hit = new THREE.Vector3()
  let pointerInside = false
  let spinVelocity = options.idleSpin
  let pitch = 0
  let pitchVelocity = 0
  let drag: { x: number; y: number; travel: number; delta: number } | null = null

  const hitTest = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect()
    raycaster.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera)
    if (!raycaster.ray.intersectSphere(bounds, hit)) {
      return false
    }
    hover.copy(object.worldToLocal(hit)).normalize()
    return true
  }
  const onPointerMove = (event: PointerEvent) => {
    const box = hero.getBoundingClientRect()
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1)
    pointerInside = hitTest(event)
    stage.style.cursor = drag ? 'grabbing' : pointerInside ? 'grab' : ''
    if (drag) {
      const deltaX = event.clientX - drag.x
      const deltaY = event.clientY - drag.y
      drag.x = event.clientX
      drag.y = event.clientY
      drag.travel += Math.abs(deltaX) + Math.abs(deltaY)
      object.rotation.y += deltaX * 0.008
      pitch = Math.max(-0.7, Math.min(0.7, pitch + deltaY * 0.005))
      spinVelocity = (deltaX * 0.008) / Math.max(0.008, drag.delta)
      pitchVelocity = 0
    }
  }
  const onPointerLeave = () => {
    pointer.set(0, 0)
    pointerInside = false
  }
  const onPointerDown = (event: PointerEvent) => {
    if (!hitTest(event)) {
      return
    }
    drag = { x: event.clientX, y: event.clientY, travel: 0, delta: 0.016 }
    stage.setPointerCapture(event.pointerId)
  }
  const onRelease = (event: PointerEvent) => {
    if (!drag) {
      return
    }
    if (drag.travel < 6 && hitTest(event)) {
      // A click, not a drag: kick every tile outward, strongest at the hit
      for (const tile of tiles) {
        tile.velocity += 1.9 * Math.exp(-tile.direction.distanceToSquared(hover) * 1.1)
      }
    }
    drag = null
    stage.style.cursor = ''
  }

  const BLAST_SECONDS = 2.95
  const explode = () => {
    // Not while the tiles are still flying in, and not twice at once
    if (blastClock >= 0 || assembleClock < 2.8) {
      return
    }
    blastClock = 0
    spinVelocity += 2.2
  }
  const onDoubleClick = (event: MouseEvent) => {
    if (hitTest(event)) {
      explode()
    }
  }
  // The Explode button is rendered by React once the object is live, so its clicks are caught on the hero
  const onHeroClick = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('[data-mosaic-explode]')) {
      explode()
    }
  }

  let clock = 0
  let lastFrame = 0
  let frame = 0
  let isOnScreen = false
  const draw = (now: number) => {
    frame = 0
    const delta = Math.min(0.05, (now - (lastFrame || now)) / 1000)
    lastFrame = now
    clock += delta
    assembleClock += delta
    if (blastClock >= 0) {
      blastClock += delta
      // The core flares while the tiles are away
      const away = Math.min(1, blastClock / 0.4) * (1 - Math.min(1, Math.max(0, (blastClock - 1.3) / 1.4)))
      coreMaterial.emissiveIntensity = 0.4 + away * 1.4
      if (blastClock > BLAST_SECONDS) {
        blastClock = -1
        coreMaterial.emissiveIntensity = 0.4
        // Landing: every tile rings once as it seats
        for (const tile of tiles) {
          tile.velocity += 0.9
        }
      }
    }

    if (drag) {
      drag.delta = delta
    } else {
      // Spin coasts back to the idle speed, pitch springs back level
      object.rotation.y += spinVelocity * delta
      spinVelocity += (options.idleSpin - spinVelocity) * (1 - Math.exp(-delta * 1.4))
      spinVelocity = Math.max(-9, Math.min(9, spinVelocity))
      pitchVelocity += (-pitch * 30 - pitchVelocity * 7) * delta
      pitch += pitchVelocity * delta
    }
    const ease = 1 - Math.exp(-delta * 3.2)
    tilt.x += (pointer.x - tilt.x) * ease
    tilt.y += (pointer.y - tilt.y) * ease
    rig.rotation.x = 0.5 + pitch + tilt.y * 0.2
    rig.rotation.y = tilt.x * 0.32
    rig.position.x = tilt.x * 0.12
    rig.position.y = Math.sin(clock * 0.8) * 0.06 - tilt.y * 0.06
    // The shadow tightens as the object dips and fades in with the core
    shadow.position.x = rig.position.x
    shadow.scale.setScalar(1 + rig.position.y * 0.8)
    shadowMaterial.opacity = theme.shadowOpacity * core.scale.x * (1 - rig.position.y * 2)
    hoverStrength += ((pointerInside && !drag ? 1 : 0) - hoverStrength) * (1 - Math.exp(-delta * 8))

    placeTiles(clock, delta)
    renderer.render(scene, camera)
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

  applyTheme()
  resize()
  placeTiles(0, 0)
  renderer.compile(scene, camera)
  options.onLive()

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isOnScreen = entries[0].isIntersecting
      if (isOnScreen) {
        schedule()
      } else {
        pause()
      }
    },
    { threshold: 0.15 },
  )
  intersectionObserver.observe(stage)
  observeSize(resize)
  observeTheme(applyTheme)
  hero.addEventListener('pointermove', onPointerMove)
  hero.addEventListener('pointerleave', onPointerLeave)
  stage.addEventListener('pointerdown', onPointerDown)
  stage.addEventListener('pointerup', onRelease)
  stage.addEventListener('pointercancel', onRelease)
  stage.addEventListener('dblclick', onDoubleClick)
  hero.addEventListener('click', onHeroClick)
  document.addEventListener('visibilitychange', onVisibilityChange)
  cleanups.push(() => {
    pause()
    intersectionObserver.disconnect()
    hero.removeEventListener('pointermove', onPointerMove)
    hero.removeEventListener('pointerleave', onPointerLeave)
    stage.removeEventListener('pointerdown', onPointerDown)
    stage.removeEventListener('pointerup', onRelease)
    stage.removeEventListener('pointercancel', onRelease)
    stage.removeEventListener('dblclick', onDoubleClick)
    hero.removeEventListener('click', onHeroClick)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    stage.style.cursor = ''
  })
  return dispose
}

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none'
const ringOffset = 'focus-visible:ring-offset-2 dark:focus-visible:ring-violet-300 dark:focus-visible:ring-offset-gray-950'
const tile = 'aspect-square rounded-[24%] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]'
const FALLBACK_TILES = [
  'bg-violet-600', 'bg-violet-400', 'bg-violet-500', 'bg-fuchsia-400',
  'bg-violet-300', 'bg-violet-700', 'bg-indigo-400', 'bg-violet-500',
  'bg-violet-500', 'bg-fuchsia-300', 'bg-violet-600', 'bg-violet-300',
  'bg-indigo-500', 'bg-violet-400', 'bg-violet-200', 'bg-violet-700',
]

const defaultLogo = (
  <svg className="size-5 text-violet-600 dark:text-violet-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <rect x="2" y="2" width="7" height="7" rx="2" />
    <rect x="11" y="2" width="7" height="7" rx="2" opacity=".55" />
    <rect x="2" y="11" width="7" height="7" rx="2" opacity=".55" />
    <rect x="11" y="11" width="7" height="7" rx="2" />
  </svg>
)

export function MosaicObjectHeroVariant1({
  brand = 'Kiln',
  logo = defaultLogo,
  navLinks = DEFAULT_NAV_LINKS,
  signIn = { label: 'Sign in', href: '#' },
  eyebrowTag = 'New',
  eyebrow = 'Kiln 3 syncs tokens straight from Figma',
  headline = 'Every piece falls into place.',
  subheadline = 'Kiln turns scattered tokens, components and docs into one design system. Change a color once and every app, email and slide picks it up.',
  primaryCta = { label: 'Start building free', href: '#' },
  secondaryCta = { label: 'See how it fits', href: '#' },
  stats = DEFAULT_STATS,
  hint = 'Drag to spin, double-click to explode',
  explodeLabel = 'Explode',
  grid = 5,
  idleSpin = 0.16,
  lightTheme = LIGHT_THEME,
  darkTheme = DARK_THEME,
  maxPixelRatio = 2,
  className = '',
  ...props
}: MosaicObjectHeroVariant1Props) {
  const heroReference = useRef<HTMLElement>(null)
  const stageReference = useRef<HTMLDivElement>(null)
  const canvasReference = useRef<HTMLCanvasElement>(null)
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    const hero = heroReference.current
    const stage = stageReference.current
    const canvas = canvasReference.current
    if (!hero || !stage || !canvas) {
      return undefined
    }
    const stop = startMosaic(hero, stage, canvas, {
      grid,
      idleSpin,
      maxPixelRatio,
      themes: { light: lightTheme, dark: darkTheme },
      onLive: () => setIsLive(true),
    })
    return () => {
      stop?.()
      setIsLive(false)
    }
  }, [grid, idleSpin, maxPixelRatio, lightTheme, darkTheme])

  return (
    <section
      ref={heroReference}
      className={`relative isolate overflow-hidden bg-white text-gray-950 dark:bg-gray-950 dark:text-white ${className}`}
      {...props}
    >
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-5 pt-5 sm:px-8 sm:pt-6">
        <a href="#" className={`flex items-center gap-2 rounded-md text-[15px] font-semibold tracking-tight focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-950 ${ring}`}>
          {logo}
          {brand}
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium text-gray-600 sm:flex dark:text-gray-300">
          {navLinks.map((link) => (
            <a key={link.label} href={link.href} className={`rounded-sm hover:text-gray-950 dark:hover:text-white ${ring}`}>
              {link.label}
            </a>
          ))}
        </nav>
        <a href={signIn.href} className={`rounded-full border border-gray-200 px-3.5 py-1.5 text-sm font-medium text-gray-950 hover:bg-gray-50 dark:border-gray-800 dark:text-white dark:hover:bg-gray-900 ${ring}`}>
          {signIn.label}
        </a>
      </header>

      <div className="mx-auto grid w-full max-w-6xl items-center gap-x-10 gap-y-2 px-5 pt-14 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-10 lg:pb-20">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 py-1 pr-3.5 pl-1.5 text-[13px] font-medium text-violet-900 dark:border-violet-400/25 dark:bg-violet-400/10 dark:text-violet-200">
            {eyebrowTag ? (
              <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase dark:bg-violet-400 dark:text-gray-950">{eyebrowTag}</span>
            ) : null}
            {eyebrow}
          </p>
          <h1 className="mt-6 text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">{headline}</h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-pretty text-gray-600 sm:text-lg dark:text-gray-300">{subheadline}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a
              href={primaryCta.href}
              className={`inline-flex h-12 items-center justify-center rounded-full bg-violet-600 px-6 text-[15px] font-semibold text-white shadow-lg shadow-violet-600/25 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none dark:bg-violet-400 dark:text-gray-950 dark:shadow-violet-500/20 ${ring} ${ringOffset}`}
            >
              {primaryCta.label}
            </a>
            <a
              href={secondaryCta.href}
              className={`group inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-gray-200 px-6 text-[15px] font-semibold text-gray-950 hover:bg-gray-50 dark:border-gray-800 dark:text-white dark:hover:bg-gray-900 ${ring} ${ringOffset}`}
            >
              {secondaryCta.label}
              <svg className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3.5 8h9M8.5 4l4 4-4 4" />
              </svg>
            </a>
          </div>
          {stats.length > 0 ? (
            <dl className="mt-10 flex max-w-md justify-between gap-6 border-t border-gray-200 pt-6 dark:border-gray-800">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-[13px] text-gray-600 dark:text-gray-400">{stat.label}</dt>
                  <dd className="mt-1 text-xl font-semibold tabular-nums">{stat.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>

        <div className="relative mx-auto w-full max-w-[420px] lg:max-w-[600px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[22%] -z-10 bg-[radial-gradient(closest-side,#ede9fe_0%,transparent_100%)] dark:bg-[radial-gradient(closest-side,rgb(109_40_217/0.36)_0%,transparent_100%)]"
          />
          {/* Stage: a CSS mosaic shows first, then the WebGL object fades in over it */}
          <div ref={stageReference} className="relative aspect-square w-full touch-pan-y select-none">
            <div
              aria-hidden="true"
              className={`absolute inset-0 flex items-center justify-center transition-opacity duration-500 motion-reduce:transition-none ${isLive ? 'opacity-0' : ''}`}
            >
              <div className="absolute bottom-[12%] h-[8%] w-[52%] rounded-[100%] bg-violet-950/25 blur-2xl dark:bg-violet-500/30" />
              <div className="grid w-[52%] [transform:perspective(900px)_rotateX(22deg)_rotateY(-28deg)_rotateZ(3deg)] grid-cols-4 gap-[3.5%]">
                {FALLBACK_TILES.map((background, index) => (
                  <span key={index} className={`${tile} ${background}`} />
                ))}
              </div>
            </div>
            {/* The canvas bleeds past the stage so flying tiles and the shadow are never cut off */}
            <canvas
              ref={canvasReference}
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-[18%] size-[136%] max-w-none transition-opacity duration-500 motion-reduce:transition-none ${isLive ? '' : 'opacity-0'}`}
            />
          </div>
          {(hint || explodeLabel) && isLive ? (
            <div className="-mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] text-gray-600 dark:text-gray-400">
              {hint ? (
                <span className="flex items-center gap-1.5">
                  <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2.5 8a5.5 2.5 0 1 0 11 0 5.5 2.5 0 0 0-11 0ZM11 4.5 13.5 8 11 11.5" />
                  </svg>
                  {hint}
                </span>
              ) : null}
              {explodeLabel ? (
                <button
                  type="button"
                  data-mosaic-explode
                  className={`rounded-full border border-gray-300 px-3 py-1 font-medium text-gray-950 transition-colors hover:bg-gray-100 motion-reduce:hidden dark:border-white/15 dark:text-white dark:hover:bg-white/10 ${ring}`}
                >
                  {explodeLabel}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
