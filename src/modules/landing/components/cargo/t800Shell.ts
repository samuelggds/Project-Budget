import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshBasicMaterial,
  MeshPhongMaterial,
} from 'three'
import { assembly } from './assembly'
import { paint } from './surfaces'
import { mix } from './timeline'

type Brush = CanvasRenderingContext2D
type Point = [number, number, number]

function badge(c: Brush, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.scale(size / 100, size / 100)
  c.fillStyle = '#07121e'
  c.fill(new Path2D('M-43 -42 H43 V20 L0 53 -43 20Z'))
  c.fillStyle = '#fff'
  c.fill(new Path2D('M-38 -37 H38 V18 L0 46 -38 18Z'))
  c.fillStyle = '#087dc0'
  c.fill(new Path2D('M-32 -31 H32 V-14 H9 V30 L0 37 -9 30 V-14 H-32Z'))
  c.fillStyle = '#081725'
  c.fill(new Path2D('M-32 -8 H-14 V26 L-32 12 Z M14 -8 H33 L19 6 33 12 19 23 14 19Z'))
  c.restore()
}

// Paint the two recessed, perforated grilles at texture resolution. One tiled
// pattern avoids the cost of thousands of individual holes on mobile GPUs.
function frontArtwork() {
  return paint(2048, 1024, (c) => {
    const edge = c.createLinearGradient(0, 0, 0, 1024)
    for (const [stop, color] of [
      '#eff7fd',
      '#fff',
      '#fafcff',
      '#ebf3fc',
      '#d6e3ef',
      '#829bb7',
    ].entries()) {
      edge.addColorStop(stop / 5, color)
    }
    c.fillStyle = edge
    c.fillRect(0, 0, 2048, 1024)
    const dot = document.createElement('canvas')
    dot.width = 14
    dot.height = 24
    const ctx = dot.getContext('2d')!
    ctx.fillStyle = '#07121e'
    for (const [x, y] of [
      [7, 6],
      [0, 18],
      [14, 18],
    ]) {
      ctx.beginPath()
      ctx.arc(x, y, 5.7, 0, 2 * Math.PI)
      ctx.fill()
    }
    function vent(y: number, h: number) {
      const path = new Path2D()
      path.roundRect(44, y, 1960, h, 33)
      c.save()
      c.lineWidth = 14
      c.strokeStyle = '#8399a9'
      c.stroke(path)
      c.clip(path)
      const mesh = c.createLinearGradient(0, y, 0, y + h)
      for (const [i, color] of ['#101c29', '#55606e', '#697580', '#3c4753', '#222f3d'].entries())
        mesh.addColorStop(i / 4, color)
      c.fillStyle = mesh
      c.fillRect(0, y, 2048, h)
      c.fillStyle = c.createPattern(dot, 'repeat')!
      c.fillRect(0, y, 2048, h)
      c.lineWidth = 20
      c.strokeStyle = '#101a24'
      c.stroke(path)
      c.restore()
    }
    vent(61, 325)
    vent(588, 226)
    c.fillStyle = '#0b131c'
    c.font = '900 150px Arial, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.save()
    c.translate(1024, 493)
    c.scale(1470 / c.measureText('THERMO KING').width, 1)
    c.lineWidth = 4
    c.strokeStyle = '#0b131c'
    c.fillText('THERMO KING', 0, 0)
    c.strokeText('THERMO KING', 0, 0)
    c.restore()
    badge(c, 1024, 137, 134)
    for (const x of [110, 540, 1508, 1938]) {
      c.fillStyle = '#96a9bc'
      c.beginPath()
      c.arc(x, 883, 16, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#263340'
      c.beginPath()
      c.arc(x, 881, 9, 0, Math.PI * 2)
      c.fill()
    }
  })
}
function sideArtwork() {
  return paint(1280, 1024, (c) => {
    const gloss = c.createLinearGradient(0, 0, 1280, 0)
    for (const [i, tone] of ['#e6f0fb', '#fff', '#eaf2fc', '#bfcedd', '#b0c5dc'].entries())
      gloss.addColorStop(i / 4, tone)
    c.fillStyle = gloss
    c.fillRect(0, 0, 1280, 1024)
    const shade = c.createLinearGradient(0, 0, 0, 1024)
    shade.addColorStop(0, '#ffffff95')
    shade.addColorStop(0.27, '#ffffff24')
    shade.addColorStop(0.68, '#fff0')
    shade.addColorStop(1, '#203f61aa')
    c.fillStyle = shade
    c.fillRect(0, 0, 1280, 1024)
    badge(c, 515, 292, 218)
    c.fillStyle = '#0b1422'
    c.textAlign = 'left'
    c.font = '900 121px Arial,sans-serif'
    c.save()
    c.translate(651, 326)
    c.scale(1.15, 1)
    c.fillText('T-800', 0, 0)
    c.restore()
    c.fillStyle = '#69829a'
    c.beginPath()
    c.roundRect(665, 500, 312, 91, 44)
    c.fill()
    c.fillStyle = '#0a1422'
    c.beginPath()
    c.roundRect(674, 505, 294, 76, 38)
    c.fill()
    c.fillStyle = '#44505a'
    c.fillRect(703, 513, 234, 10)
    c.fillStyle = '#fff'
    c.beginPath()
    c.roundRect(999, 465, 86, 120, 10)
    c.fill()
    c.fillStyle = '#159c72'
    c.beginPath()
    c.arc(1042, 512, 32, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#27445a'
    c.fillRect(1012, 557, 60, 5)
    c.fillStyle = '#092550'
    c.font = 'italic 900 54px Arial,sans-serif'
    c.fillText('T-SERIES', 744, 802)
    c.fillStyle = '#008ac8'
    c.fillRect(748, 817, 279, 6)
    c.fillStyle = '#8097ad'
    c.fillRect(1245, 0, 4, 1024)
    c.fillStyle = '#eaf3fd'
    c.fillRect(1249, 0, 6, 1024)
  })
}

// Sample the rounded moulding in two directions so the artwork wraps around
// the end caps and follows the curved chin instead of floating on a flat plane.
function skin(cols: number, rows: number, point: (u: number, v: number) => Point) {
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows
      positions.push(...point(u, v))
      uv.push(u, v)
      const n = j * (cols + 1) + i
      if (i && j) indices.push(n - cols - 2, n - cols - 1, n - 1, n - 1, n - cols - 1, n)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g.toNonIndexed()
}
const depth = (v: number) => -0.369 + 0.144 * (1 - v) ** 4 + 0.065 * v ** 10
const height = (v: number) => 0.684 * (v - 0.5)
function cap(u: number, v: number, sign: number): Point {
  const d = depth(v)
  const r = 0.199 - 0.03 * (1 - v) ** 5 - 0.017 * v ** 12
  const angle = (Math.min(1, Math.max(0, (u - 0.17) / 0.35)) * Math.PI) / 2
  const z = 0.815 + r * Math.sin(angle) - 0.164 * Math.max(0, 1 - u / 0.17)
  const x = mix(d + r * (1 - Math.cos(angle)), 0.316, Math.max(0, (u - 0.52) / 0.48))
  return [x, height(v), sign * z]
}
export function shell() {
  const face = assembly(),
    casing = assembly()
  const shellMaterial = new MeshPhongMaterial({
    color: 0xe8f3ff,
    side: DoubleSide,
    specular: 0x8695ad,
    shininess: 50,
  })
  const seam = new MeshBasicMaterial({ color: 0x33485d, side: DoubleSide })
  const facePrint = new MeshBasicMaterial({ map: frontArtwork(), side: DoubleSide })
  const endPrint = new MeshBasicMaterial({ map: sideArtwork(), side: DoubleSide })
  const origin: Point = [0, 0, 0]
  // Only subdivide along the curvature. The grille is straight across its width.
  face.add(
    skin(1, 32, (u, v) => [depth(v), height(v), 1.297 * (u - 0.5)]),
    facePrint,
    origin,
  )
  for (const sign of [-1, 1]) {
    face.add(
      skin(1, 32, (u, v) => [depth(v) + 0.043 * u, height(v), 0.6485 * sign]),
      shellMaterial,
      origin,
    )
    const endCap = skin(32, 32, (u, v) => cap(u, v, sign))
    // The badge is on the right-hand service panel only.
    if (sign < 0) {
      const uv = endCap.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setX(i, 0.12 + 0.17 * uv.getX(i))
    }
    casing.add(endCap, endPrint, origin)
    casing.add(
      skin(1, 32, (u, v) => [depth(v) + 0.018 * u, height(v), sign * (0.646 + 0.012 * u)]),
      seam,
      origin,
    )
    casing.add(
      skin(1, 32, (u, v) => [mix(depth(v), 0.316, u), height(v), 0.652 * sign]),
      shellMaterial,
      origin,
    )
    const level = sign > 0 ? 1 : 0
    face.add(
      skin(1, 1, (u, v) => [depth(level) + 0.043 * v, height(level), 1.297 * (u - 0.5)]),
      shellMaterial,
      origin,
    )
    for (const flank of [-1, 1]) {
      casing.add(
        skin(32, 1, (u, v) => {
          const [x, y, z] = cap(u, level, flank)
          return [mix(x, 0.316, v), y, z]
        }),
        shellMaterial,
        origin,
      )
    }
  }
  casing.box(shellMaterial, [0.589, 0.031, 1.302], [0.021, 0.326, 0], 0.008)
  casing.box(seam, [0.51, 0.012, 1.06], [0.043, 0.345, 0], 0.006)
  for (let i = 0; i < 14; i++)
    casing.box(shellMaterial, [0.012, 0.011, 1.035], [-0.187 + 0.035 * i, 0.353, 0])
  casing.box(shellMaterial, [0.042, 0.654, 1.969], [0.303, -0.004, 0], 0.017)
  return { lid: casing.finish(), grille: face.finish() }
}
