import {
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  RingGeometry,
  Texture,
  TorusGeometry,
} from 'three'
import { assembly } from './assembly'
import { brushed, paint } from './surfaces'
import type { unitSequence } from './timeline'

const turn = Math.PI / 2
const centers = [-0.607, 0, 0.607]

// A pitched, swept blade. It is copied around the shaft and merged with the hub.
function blade() {
  const position: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= 10; i++) {
    const r = i / 10,
      radius = 0.045 + 0.186 * r
    for (let j = 0; j <= 4; j++) {
      const v = j / 4
      const angle = 0.68 * r * r + (0.59 + 0.14 * Math.sin(Math.PI * r)) * v
      const depth = (v - 0.5) * (0.019 + 0.033 * r) + 0.009 * Math.sin(Math.PI * v)
      position.push(depth, radius * Math.cos(angle), radius * Math.sin(angle))
      const n = 5 * i + j
      if (i && j) indices.push(n - 6, n - 5, n - 1, n - 1, n - 5, n)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry.toNonIndexed()
}

// The air passes across tightly packed aluminium fins between copper return bends.
function finTexture() {
  return paint(1024, 512, (c) => {
    const wash = c.createLinearGradient(0, 0, 0, 512)
    for (const [i, tone] of ['#1a344d', '#92b6c7', '#3f5c70', '#9cbcca', '#527590', '#182a3c'].entries())
      wash.addColorStop(i / 5, tone)
    c.fillStyle = wash
    c.fillRect(0, 0, 1024, 512)
    for (let y = 10; y < 512; y += 32) {
      c.fillStyle = '#0a263eb0'
      c.fillRect(0, y, 1024, 11)
      c.fillStyle = '#eefaff9c'
      c.fillRect(0, y, 1024, 2)
    }
    for (let x = 0; x < 1024; x += 8) {
      c.fillStyle = '#0c1b2dcc'
      c.fillRect(x, 0, 3, 512)
      c.fillStyle = '#def7ffe6'
      c.fillRect(x + 3, 0, 2, 512)
    }
  })
}

function shaft(radius: number, length: number) {
  return new CylinderGeometry(radius, radius, length, 32).rotateZ(turn).toNonIndexed()
}

// Origin at the centre of the unit. The front grille faces -X, the cargo is at +X.
export function buildCondenser(mist: Texture) {
  const root = new Group()
  const pearl = new MeshPhongMaterial({ color: 0xf4f9ff, specular: 0xd6efff, shininess: 72 })
  const silver = new MeshPhongMaterial({ color: 0x96aec3, specular: 0xe5f8ff, shininess: 25 })
  const dark = new MeshPhongMaterial({ color: 0x10202e, specular: 0x94afc0, shininess: 39 })
  const black = new MeshBasicMaterial({ color: 0x081521 })
  const copper = new MeshPhongMaterial({ color: 0xe17036, specular: 0xffd8af, shininess: 19 })
  const bright = new MeshBasicMaterial({ map: brushed() })
  const steel = new MeshPhongMaterial({
    color: 0x3c5061,
    side: DoubleSide,
    specular: 0xb2d8e6,
    shininess: 38,
  })
  const rear = assembly()
  rear.box(dark, [0.096, 0.91, 1.965], [0.31, 0, 0], 0.042)
  rear.box(silver, [0.02, 0.83, 1.89], [0.255, 0, 0], 0.01)
  for (const z of [-0.86, -0.64, 0, 0.64, 0.86]) {
    rear.box(bright, [0.032, 0.8, 0.063], [0.236, 0, z], 0.01)
    for (const y of [-0.33, 0.33]) rear.add(shaft(0.022, 0.015), dark, [0.216, y, z])
  }
  for (const y of [-0.432, 0.432]) rear.box(bright, [0.104, 0.045, 1.95], [0.258, y, 0], 0.01)
  const base = rear.finish()

  const exchanger = assembly()
  const fins = new MeshBasicMaterial({ map: finTexture() })
  exchanger.box(dark, [0.143, 0.774, 1.67], [0.11, 0, 0])
  exchanger.panel(fins, 1.66, 0.763, [0.036, 0, 0], -turn)
  for (const sign of [-1, 1]) {
    exchanger.box(silver, [0.196, 0.839, 0.035], [0.115, 0, 0.843 * sign], 0.008)
    exchanger.box(bright, [0.19, 0.043, 1.728], [0.11, 0.395 * sign, 0], 0.008)
    // Half toruses turn the tube back into the coil at alternating ends.
    for (let i = 0; i < (sign > 0 ? 7 : 6); i++) {
      const y = (i - (sign > 0 ? 3 : 2.5)) * 0.105
      for (const x of [0.072, 0.153]) {
        const bend = new TorusGeometry(0.02625, 0.0125, 8, 16, Math.PI).rotateZ(-turn).toNonIndexed()
        exchanger.add(bend, copper, [x, y, 0.905 * sign], -turn * sign)
        for (const dy of [-0.02625, 0.02625]) {
          exchanger.add(shaft(0.0125, 0.05), copper, [x, y + dy, 0.883 * sign], turn)
        }
      }
    }
    exchanger.add(shaft(0.025, 0.11), copper, [0.095, 0.341 * sign, -0.914], turn)
    exchanger.add(shaft(0.034, 0.036), silver, [0.095, 0.341 * sign, -0.974], turn)
  }
  const coil = exchanger.finish()

  const motors = assembly()
  const rotor = assembly()
  for (let i = 0; i < 7; i++) {
    rotor.add(blade().rotateX((i * Math.PI * 2) / 7), steel, [0, 0, 0])
  }
  rotor.add(shaft(0.067, 0.092), dark, [0, 0, 0])
  rotor.add(shaft(0.046, 0.01), silver, [-0.049, 0, 0])
  rotor.add(shaft(0.021, 0.014), dark, [-0.056, 0, 0])
  const rotorTemplate = rotor.finish()
  const wheels = centers.map((z) => {
    const wheel = rotorTemplate.clone()
    wheel.position.set(-0.116, 0.068, z)
    motors.add(shaft(0.082, 0.093), dark, [-0.027, 0.068, z])
    for (let i = 0; i < 4; i++) {
      const arm = (i * Math.PI) / 2
      const strut = new CylinderGeometry(0.009, 0.009, 0.25, 8).rotateX(arm).toNonIndexed()
      motors.add(strut, dark, [-0.04, 0.068 + 0.122 * Math.cos(arm), z + 0.122 * Math.sin(arm)])
    }
    motors.add(new TorusGeometry(0.25, 0.015, 8, 56).toNonIndexed(), dark, [-0.115, 0.068, z], turn)
    motors.add(new TorusGeometry(0.25, 0.01, 8, 56).toNonIndexed(), silver, [-0.036, 0.068, z], turn)
    for (const dir of [-1, 1])
      motors.box(silver, [0.081, 0.051, 0.063], [-0.077, 0.068 + dir * 0.247, z], 0.009)
    return wheel
  })
  for (const y of [-0.221, 0.357]) motors.box(dark, [0.063, 0.042, 1.84], [-0.065, y, 0], 0.012)
  const bank = motors.finish()
  bank.add(...wheels)

  // Lift the U-shaped cover independently of the front fascia and its wire guards.
  const casing = assembly()
  casing.box(pearl, [0.606, 0.12, 2.099], [-0.004, 0.46, 0], 0.058)
  casing.box(silver, [0.504, 0.014, 1.968], [-0.001, 0.4, 0])
  for (const sign of [-1, 1]) {
    casing.box(pearl, [0.593, 0.94, 0.104], [0, -0.02, sign * 0.996], 0.052)
    for (let i = 0; i < 8; i++) {
      const y = -0.176 + i * 0.057
      casing.box(black, [0.255, 0.032, 0.011], [-0.017, y, sign * 1.049], 0.004)
      casing.box(silver, [0.253, 0.006, 0.013], [-0.017, y - 0.014, sign * 1.049])
    }
    for (const x of [-0.218, 0.198]) {
      for (const y of [-0.37, 0.348]) casing.add(shaft(0.014, 0.008), dark, [x, y, 1.049 * sign], turn)
    }
  }
  const lid = casing.finish()

  const face = assembly()
  for (const y of [-0.462, 0.438]) face.box(pearl, [0.112, 0.117, 2.06], [-0.258, y, 0], 0.045)
  for (const sign of [-1, 1]) {
    face.box(pearl, [0.1, 0.952, 0.125], [-0.263, -0.009, sign * 0.96], 0.044)
    face.box(dark, [0.076, 0.584, 0.036], [-0.257, 0.068, sign * 0.897], 0.008)
    for (const y of [0.369, -0.361]) face.add(shaft(0.013, 0.009), silver, [-0.315, y, 0.957 * sign])
  }
  face.box(bright, [0.081, 0.052, 1.84], [-0.283, 0.379, 0], 0.009)
  face.box(dark, [0.078, 0.053, 1.854], [-0.27, 0.345, 0], 0.009)
  face.box(dark, [0.086, 0.055, 1.83], [-0.265, -0.207, 0], 0.009)
  for (let i = 0; i < 5; i++) {
    face.box(dark, [0.086, 0.023, 1.811], [-0.267, -0.255 - i * 0.035, 0], 0.006)
  }
  for (const z of centers) {
    face.add(new TorusGeometry(0.254, 0.014, 8, 48).toNonIndexed(), silver, [-0.298, 0.068, z], turn)
    for (let i = 1; i < 9; i++) {
      const r = 0.029 * i
      face.add(
        new RingGeometry(r - 0.0045, r + 0.0045, 56).toNonIndexed(),
        dark,
        [-0.31, 0.068, z],
        -turn,
      )
    }
    for (let i = 0; i < 5; i++) {
      face.add(
        new CylinderGeometry(0.0047, 0.0047, 0.51, 6).rotateX((i * Math.PI) / 5).toNonIndexed(),
        dark,
        [-0.312, 0.068, z],
      )
    }
    face.add(shaft(0.038, 0.016), dark, [-0.315, 0.068, z])
    face.add(shaft(0.018, 0.018), silver, [-0.319, 0.068, z])
  }
  for (const z of [-0.308, 0.308]) face.box(dark, [0.056, 0.533, 0.087], [-0.248, 0.068, z], 0.016)
  const grille = face.finish()

  const shadow = new Mesh(
    new PlaneGeometry(6, 2.8),
    new MeshBasicMaterial({
      color: 0x1a446f,
      map: mist,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -turn
  root.add(base, coil, bank, lid, grille, shadow)
  function pose(s: ReturnType<typeof unitSequence>) {
    lid.position.set(-0.54 * s.spread, 1.72 * s.lid, 0)
    grille.position.set(-1.72 * s.grille, -0.275 * s.grille, 0)
    bank.position.set(-0.61 * s.fans, -0.09 * s.fans, 0)
    coil.position.set(0.45 * s.coil, 0.075 * s.coil, 0)
    base.position.set(1.64 * s.spread, 0.3 * s.spread, 0)
    wheels.forEach((fan, i) => {
      fan.rotation.x = s.rotation + i * 0.55
    })
    shadow.visible = s.closeUp > 0
    shadow.position.y = -0.74 - 0.35 * s.spread
    shadow.material.opacity = 0.49 * s.closeUp
    shadow.scale.x = 0.46 + 0.54 * s.spread
  }
  return { root, pose }
}
