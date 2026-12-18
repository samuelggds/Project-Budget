import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  Texture,
  RepeatWrapping,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { brushed, fan, haze, paint, side, tread, wall } from './surfaces'

type Point = [number, number, number]
const turn = Math.PI / 2

// Bake the fixed pieces of each moving assembly together. A rail with 40 slots
// costs the same number of draw calls as a solid rail.
function assembly() {
  const group = new Group()
  const pieces = new Map<Material, BufferGeometry[]>()
  function add(g: BufferGeometry, m: Material, [x, y, z]: Point, yaw = 0, pitch = 0) {
    g.rotateX(pitch).rotateY(yaw).translate(x, y, z)
    if (!pieces.has(m)) pieces.set(m, [])
    pieces.get(m)!.push(g)
  }
  function box(material: Material, [w, h, d]: Point, position: Point, radius = 0) {
    const shape = radius
      ? new RoundedBoxGeometry(w, h, d, 2, radius)
      : new BoxGeometry(w, h, d).toNonIndexed()
    add(shape, material, position)
  }
  function panel(material: Material, w: number, h: number, position: Point, yaw = 0, pitch = 0) {
    add(new PlaneGeometry(w, h).toNonIndexed(), material, position, yaw, pitch)
  }
  function finish() {
    for (const [material, parts] of pieces) {
      const geometry = mergeGeometries(parts)
      group.add(new Mesh(geometry, material))
      parts.forEach((part) => part.dispose())
    }
    pieces.clear()
    return group
  }
  return { box, panel, finish }
}

export function buildCargo(logo: HTMLImageElement | null) {
  const root = new Group()
  const surface = (map: Texture) => new MeshBasicMaterial({ map })
  const ivory = new MeshPhongMaterial({ color: 0xf6faff, specular: 0x8894a0, shininess: 45 })
  const edge = new MeshPhongMaterial({ color: 0x95a7b8, specular: 0xffffff, shininess: 30 })
  const black = new MeshPhongMaterial({ color: 0x192734, specular: 0x3e4c57 })
  const chrome = surface(brushed())
  const livery = surface(side(logo))
  const inside = surface(wall())
  const grille = surface(fan())
  grille.transparent = true
  grille.alphaTest = 0.5
  const lamp = new MeshBasicMaterial({ color: 0xf9ffff })
  const reflector = new MeshBasicMaterial({ color: 0xe12835 })
  const rubber = new MeshBasicMaterial({ color: 0x0b1726 })
  const light = new MeshBasicMaterial({ color: 0x65e5ff })
  const mist = haze()
  function halo(color: number, opacity: number) {
    return new MeshBasicMaterial({ map: mist, transparent: true, color, opacity, depthWrite: false })
  }
  const occlusion = halo(0x132844, 0.6)
  const led = halo(0x68e0ff, 0.74)
  const base = assembly()
  base.box(black, [5.79, 0.22, 2.32], [0, -0.14, 0], 0.03)
  base.box(edge, [5.82, 0.14, 2.45], [0, -0.045, 0], 0.02)
  base.panel(surface(tread()), 2.3, 5.64, [0, 0.027, 0], turn, -turn)
  for (const sign of [-1, 1]) {
    base.box(black, [5.7, 0.15, 0.11], [0, -0.29, 0.82 * sign], 0.012)
    base.box(edge, [5.7, 0.035, 0.14], [0, -0.34, 0.82 * sign])
    base.box(chrome, [5.88, 0.17, 0.054], [0, -0.06, 1.21 * sign], 0.008)
    for (let i = -5; i <= 5; i++) {
      base.box(lamp, [0.32, 0.049, 0.01], [i * 0.53, -0.06, 1.24 * sign])
      base.box(reflector, [0.16, 0.049, 0.012], [i * 0.53 - 0.08, -0.06, 1.24 * sign])
      if (sign === 1) base.box(black, [0.056, 0.12, 2.31], [i * 0.55, -0.196, 0])
    }
  }
  const floor = base.finish()
  const sides = [-1, 1].map((sign) => {
    const panel = assembly()
    panel.box(ivory, [5.68, 2.46, 0.09], [0, 1.255, 1.175 * sign], 0.014)
    panel.panel(livery, 5.65, 2.43, [0, 1.26, 1.221 * sign], sign === 1 ? 0 : Math.PI)
    panel.panel(inside, 5.65, 2.44, [0, 1.26, 1.129 * sign], sign === 1 ? Math.PI : 0)
    for (const y of [0.27, 1.04]) {
      panel.box(chrome, [5.64, 0.081, 0.018], [0, y, 1.119 * sign])
      for (let i = -19; i <= 19; i++) {
        panel.box(rubber, [0.076, 0.028, 0.006], [i * 0.144, y, 1.107 * sign])
      }
    }
    for (const x of [-2.8, 2.8]) {
      panel.box(chrome, [0.076, 2.47, 0.126], [x, 1.253, sign * 1.18], 0.008)
      panel.box(black, [0.009, 2.43, 0.005], [x - 0.04 * Math.sign(x), 1.26, sign * 1.222])
    }
    panel.box(chrome, [5.68, 0.049, 0.046], [0, 2.46, sign * 1.212], 0.006)
    return panel.finish()
  })

  const roofPanel = assembly()
  roofPanel.box(ivory, [5.84, 0.105, 2.45], [0, 2.54, 0], 0.035)
  roofPanel.panel(inside, 5.73, 2.24, [0, 2.485, 0], 0, turn)
  for (const sign of [-1, 1]) {
    roofPanel.box(chrome, [5.82, 0.087, 0.042], [0, 2.53, 1.214 * sign], 0.009)
    roofPanel.box(edge, [0.05, 0.086, 2.42], [2.893 * sign, 2.537, 0], 0.013)
    for (const x of [-1.6, 0, 1.6]) {
      roofPanel.box(edge, [1.18, 0.03, 0.11], [x, 2.47, sign * 0.825])
      roofPanel.box(lamp, [1.14, 0.032, 0.084], [x, 2.462, sign * 0.825])
      roofPanel.panel(led, 1.85, 0.59, [x, 2.439, sign * 0.825], 0, turn)
    }
    for (const x of [-2.71, 2.71]) {
      roofPanel.box(black, [0.17, 0.056, 0.03], [x, 2.52, 1.226 * sign], 0.009)
      roofPanel.box(reflector, [0.115, 0.038, 0.034], [x, 2.52, 1.234 * sign], 0.008)
    }
  }
  const roof = roofPanel.finish()

  const bulkhead = assembly()
  bulkhead.box(ivory, [0.09, 2.47, 2.44], [-2.88, 1.255, 0], 0.02)
  bulkhead.panel(surface(wall(true)), 2.29, 2.455, [-2.833, 1.26, 0], turn)
  bulkhead.panel(occlusion, 2.84, 1.76, [-2.93, 1.81, 0], -turn)
  for (const sign of [-1, 1]) {
    bulkhead.box(chrome, [0.107, 2.5, 0.1], [-2.88, 1.23, sign * 1.18], 0.016)
    bulkhead.box(edge, [0.024, 1.18, 0.045], [-2.935, 0.61, sign * 0.86], 0.011)
  }
  bulkhead.box(edge, [0.12, 0.15, 2.46], [-2.88, -0.052, 0], 0.01)
  for (const z of [-0.84, 0.84]) {
    bulkhead.box(black, [0.03, 1.24, 0.03], [-2.96, 0.605, z], 0.006)
    for (const y of [0.18, 0.83]) bulkhead.box(chrome, [0.055, 0.04, 0.085], [-2.96, y, z])
  }
  const front = bulkhead.finish()

  // Condenser at the front and the evaporator high on the inside of the box.
  const condenser = assembly()
  condenser.box(black, [0.24, 0.92, 1.96], [-3.025, 1.935, 0], 0.09)
  condenser.box(ivory, [0.62, 1.04, 2.1], [-3.315, 1.95, 0], 0.132)
  condenser.box(black, [0.037, 0.48, 1.88], [-3.62, 2.06, 0], 0.018)
  for (const z of [-0.59, 0, 0.59]) {
    condenser.panel(grille, 0.45, 0.45, [-3.648, 2.06, z], -turn)
  }
  for (let i = 0; i < 6; i++) {
    condenser.box(rubber, [0.022, 0.024, 1.68], [-3.626, 1.56 + i * 0.04, 0], 0.006)
  }
  condenser.box(chrome, [0.03, 0.055, 1.88], [-3.614, 2.34, 0])
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      condenser.box(black, [0.235, 0.029, 0.016], [-3.29, 1.82 + i * 0.052, 1.05 * sign], 0.004)
    }
  }
  const unit = condenser.finish()
  const cooler = assembly()
  cooler.panel(occlusion, 2.7, 1.7, [-2.823, 1.9, 0], turn)
  cooler.box(edge, [0.6, 0.65, 2.03], [-2.5, 2.13, 0], 0.072)
  cooler.box(ivory, [0.66, 0.64, 1.99], [-2.45, 2.13, 0], 0.068)
  cooler.box(black, [0.03, 0.44, 1.82], [-2.118, 2.171, 0], 0.013)
  for (const z of [-0.58, 0, 0.58]) {
    cooler.panel(grille, 0.414, 0.414, [-2.098, 2.17, z], turn)
  }
  cooler.box(rubber, [0.08, 0.073, 1.7], [-2.162, 1.884, 0], 0.01)
  cooler.box(light, [0.081, 0.023, 1.64], [-2.149, 1.888, 0])
  cooler.panel(led, 2.54, 0.63, [-2.055, 1.88, 0], turn)
  const evaporator = cooler.finish()

  const frame = assembly()
  frame.box(chrome, [0.11, 0.09, 2.46], [2.89, 2.453, 0], 0.012)
  frame.box(chrome, [0.12, 0.16, 2.46], [2.89, -0.05, 0], 0.014)
  for (const sign of [-1, 1]) {
    frame.box(chrome, [0.11, 2.45, 0.084], [2.89, 1.23, sign * 1.19], 0.01)
    frame.box(black, [0.06, 2.42, 0.019], [2.884, 1.223, sign * 1.142])
    frame.box(reflector, [0.03, 0.064, 0.34], [2.96, -0.05, sign * 0.93], 0.004)
  }
  const rear = frame.finish()
  const doors = [-1, 1].map((sign) => {
    const leaf = assembly()
    const z = -0.569 * sign
    leaf.box(black, [0.09, 2.38, 1.133], [0, 1.22, z], 0.014)
    leaf.box(ivory, [0.097, 2.32, 1.08], [0, 1.22, z], 0.015)
    leaf.panel(inside, 1.065, 2.28, [-0.051, 1.22, z], -turn)
    for (const y of [0.26, 1.22, 2.19]) {
      leaf.box(chrome, [0.056, 0.09, 0.29], [0.058, y, -0.089 * sign], 0.008)
      leaf.box(edge, [0.085, 0.14, 0.069], [0.062, y, 0], 0.012)
    }
    for (const dz of [0.36, 0.95]) {
      leaf.box(chrome, [0.05, 2.37, 0.041], [0.078, 1.22, -dz * sign], 0.016)
      for (const y of [0.136, 1.2, 2.31])
        leaf.box(edge, [0.073, 0.086, 0.109], [0.077, y, -dz * sign], 0.009)
      leaf.box(black, [0.076, 0.08, 0.244], [0.094, 0.61, (-dz + 0.064) * sign], 0.009)
      leaf.box(chrome, [0.025, 0.036, 0.197], [0.132, 0.61, (-dz + 0.067) * sign], 0.006)
    }
    const door = leaf.finish()
    door.position.set(2.905, 0, sign * 1.137)
    rear.add(door)
    return door
  })

  const shadow = new Mesh(new PlaneGeometry(10.6, 5.3), halo(0x224a71, 0.55))
  shadow.rotation.x = -turn
  shadow.position.y = -0.49
  root.add(shadow, floor, ...sides, roof, front, unit, evaporator, rear)
  const air = airStreams()
  root.add(air)
  return { root, floor, sides, roof, front, unit, evaporator, rear, doors, shadow, air }
}

// A stream of cold air travels from the evaporator along the ceiling and curls down.
function airStreams() {
  const geo = new BufferGeometry()
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  // A single wrapping texture gives every stream a soft edge and a travelling highlight.
  const streak = paint(512, 64, (ctx) => {
    const glow = ctx.createLinearGradient(0, 0, 0, 64)
    for (const [i, color] of ['#00bcff00', '#20c4ff55', '#e6fffff4', '#20c4ff55', '#00bcff00'].entries())
      glow.addColorStop(i / 4, color)
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 512, 64)
    ctx.globalCompositeOperation = 'destination-in'
    const fade = ctx.createLinearGradient(0, 0, 512, 0)
    fade.addColorStop(0, '#fff1')
    fade.addColorStop(0.7, '#fffd')
    fade.addColorStop(1, '#fff1')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 512, 64)
  })
  streak.wrapS = RepeatWrapping
  for (let lane = 0; lane < 19; lane++) {
    const z = (lane - 9) * 0.087
    const start = positions.length / 3
    for (let i = 0; i <= 64; i++) {
      const t = i / 64,
        angle = lane * 2.4
      const x = -2.08 + 4.62 * t
      const y = 1.89 - 0.55 * t - 1.01 * t ** 3 + 0.08 * Math.sin(6 * t + angle) * t
      const half = (0.012 + 0.007 * (lane % 3)) * Math.sin(Math.PI * t) ** 0.4
      const mid = z * (1 + 0.19 * t) + 0.042 * Math.sin(t * 5 + angle) * t
      for (const sign of [-1, 1]) {
        positions.push(x, y + sign * half, mid)
        uv.push(t * 2.6 + lane * 0.381, (sign + 1) / 2)
      }
      const j = start + i * 2
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
  }
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  return new Mesh(
    geo,
    new MeshBasicMaterial({ map: streak, transparent: true, side: DoubleSide, depthWrite: false }),
  )
}
