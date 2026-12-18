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
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
  Texture,
  TorusGeometry,
} from 'three'
import { shell } from './t800Shell'
import { assembly } from './assembly'
import { brushed, paint } from './surfaces'
import type { unitSequence } from './timeline'

const turn = Math.PI / 2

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
  return new CylinderGeometry(radius, radius, length, radius < 0.025 ? 8 : 20)
    .rotateZ(turn)
    .toNonIndexed()
}

// Origin at the centre of the unit. The front grille faces -X, the cargo is at +X.
export function buildCondenser(mist: Texture) {
  const root = new Group()
  const { lid, grille } = shell()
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
  // Illustrative engine cradle, compressor, drive pulleys and service lines.
  const rear = assembly()
  const brass = new MeshPhongMaterial({ color: 0xd79440, specular: 0xffefba, shininess: 32 })
  const body = new MeshPhongMaterial({ color: 0x284666, specular: 0x98a4b4, shininess: 32 })
  rear.box(dark, [0.07, 0.583, 1.87], [0.28, 0, 0], 0.028)
  rear.box(silver, [0.02, 0.542, 1.815], [0.24, 0, 0], 0.009)
  for (const z of [-0.863, -0.6, 0, 0.6, 0.863]) {
    rear.box(bright, [0.02, 0.569, 0.04], [0.22, 0, z])
    for (const y of [-0.247, 0.247]) rear.add(shaft(0.015, 0.015), dark, [0.198, y, z])
  }
  for (const y of [-0.302, 0.303]) rear.box(bright, [0.34, 0.045, 1.922], [0.141, y, 0], 0.01)
  rear.box(body, [0.224, 0.323, 0.611], [0.082, -0.073, -0.378], 0.049)
  rear.box(dark, [0.235, 0.09, 0.591], [0.075, 0.113, -0.378], 0.027)
  rear.box(silver, [0.213, 0.043, 0.508], [0.08, 0.17, -0.381], 0.02)
  for (const z of [-0.579, -0.409, -0.239]) {
    rear.add(new CylinderGeometry(0.024, 0.024, 0.039, 8).toNonIndexed(), brass, [0.064, 0.206, z])
    rear.box(steel, [0.032, 0.159, 0.041], [-0.041, -0.014, z], 0.007)
    rear.add(shaft(0.016, 0.023), silver, [-0.067, 0.036, z])
  }
  for (const z of [0.4, 0.61]) {
    rear.add(new CylinderGeometry(0.088, 0.088, 0.366, 28).toNonIndexed(), dark, [0.095, -0.06, z])
    for (const y of [-0.212, 0.079])
      rear.add(new CylinderGeometry(0.091, 0.091, 0.013, 28).toNonIndexed(), silver, [0.095, y, z])
    rear.add(new CylinderGeometry(0.052, 0.052, 0.072, 20).toNonIndexed(), brass, [0.095, 0.151, z])
  }
  for (const [z, r] of [
    [-0.7, 0.098],
    [-0.075, 0.118],
    [0.16, 0.079],
    [0.804, 0.085],
  ]) {
    rear.add(shaft(r, 0.191), dark, [0.094, -0.088, z])
    for (let i = 0; i < 5; i++) rear.add(shaft(r + 0.004, 0.012), steel, [0.122 - i * 0.021, -0.088, z])
    rear.add(shaft(r * 0.84, 0.022), brass, [-0.012, -0.088, z])
    rear.add(shaft(r * 0.69, 0.026), black, [-0.017, -0.088, z])
    rear.add(shaft(r * 0.32, 0.04), silver, [-0.039, -0.088, z])
  }
  for (const y of [-0.195, 0.019]) {
    rear.box(black, [0.024, 0.013, 0.628], [-0.024, y, -0.39])
  }
  for (const [i, z] of [0.38, 0.59].entries()) {
    const line = new CatmullRomCurve3([
      new Vector3(0.095, 0.16, z),
      new Vector3(0.06, 0.241, z),
      new Vector3(-0.013, 0.237, z - 0.1),
      new Vector3(-0.018, 0.237 - i * 0.05, 0.119),
      new Vector3(-0.038, 0.152 - i * 0.05, 0.03),
      new Vector3(0.022, 0.029, 0.03),
    ])
    rear.add(new TubeGeometry(line, 24, 0.014, 8, false).toNonIndexed(), i ? dark : copper, [0, 0, 0])
  }
  // Oil filter, hoses, fasteners and mounting feet stay with the drive.
  for (const z of [-0.8, 0.775]) {
    rear.box(bright, [0.238, 0.036, 0.154], [0.08, -0.27, z], 0.008)
    rear.add(new CylinderGeometry(0.052, 0.052, 0.192, 24).toNonIndexed(), dark, [0.117, 0.114, z])
    rear.add(new CylinderGeometry(0.055, 0.055, 0.031, 24).toNonIndexed(), brass, [0.117, 0.144, z])
    rear.add(new CylinderGeometry(0.037, 0.037, 0.022, 12).toNonIndexed(), silver, [0.117, 0.221, z])
  }
  for (const z of [-0.548, -0.374, -0.197]) {
    const fuel = new CatmullRomCurve3([
      new Vector3(0.064, 0.205, z),
      new Vector3(-0.036, 0.228, z),
      new Vector3(-0.079, 0.17, z),
      new Vector3(-0.079, 0.067, z),
      new Vector3(-0.051, 0.046, z),
    ])
    rear.add(new TubeGeometry(fuel, 12, 0.009, 6, false).toNonIndexed(), brass, [0, 0, 0])
  }
  const base = rear.finish()

  const exchanger = assembly()
  const fins = new MeshBasicMaterial({ map: finTexture() })
  exchanger.box(dark, [0.084, 0.499, 1.127], [-0.211, 0, 0])
  exchanger.panel(fins, 1.126, 0.487, [-0.255, 0, 0], -turn)
  for (const sign of [-1, 1]) {
    exchanger.box(silver, [0.102, 0.546, 0.021], [-0.21, 0, 0.57 * sign], 0.005)
    exchanger.box(bright, [0.112, 0.029, 1.16], [-0.18, 0.252 * sign, 0], 0.005)
    for (let i = 0; i < (sign > 0 ? 7 : 6); i++) {
      const y = (i - (sign > 0 ? 3 : 2.5)) * 0.067
      const bend = new TorusGeometry(0.01675, 0.0095, 6, 10, Math.PI).rotateZ(-turn).toNonIndexed()
      exchanger.add(bend, copper, [-0.202, y, 0.612 * sign], -turn * sign)
      for (const dy of [-0.01675, 0.01675])
        exchanger.add(shaft(0.0095, 0.035), copper, [-0.202, y + dy, 0.596 * sign], turn)
    }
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
  const wheel = rotor.finish()
  wheel.position.set(-0.102, 0, 0)
  motors.add(shaft(0.083, 0.083), dark, [-0.063, 0, 0])
  for (let i = 0; i < 4; i++) {
    const arm = ((i + 0.5) * Math.PI) / 2
    const strut = new CylinderGeometry(0.012, 0.012, 0.297, 8).rotateX(arm).toNonIndexed()
    motors.add(strut, dark, [-0.047, 0.141 * Math.cos(arm), 0.141 * Math.sin(arm)])
  }
  motors.add(new TorusGeometry(0.26, 0.018, 8, 48).toNonIndexed(), dark, [-0.109, 0, 0], turn)
  motors.add(new TorusGeometry(0.26, 0.011, 8, 48).toNonIndexed(), silver, [-0.043, 0, 0], turn)
  for (const sign of [-1, 1]) {
    motors.box(dark, [0.066, 0.032, 1.18], [-0.099, 0.281 * sign, 0], 0.008)
    for (const z of [0.29, 0.566]) {
      motors.box(dark, [0.056, 0.55, 0.036], [-0.098, 0, z * sign], 0.006)
      for (const y of [-0.251, 0.251]) motors.add(shaft(0.015, 0.02), silver, [-0.135, y, z * sign])
    }
    motors.box(steel, [0.018, 0.49, 0.226], [-0.062, 0, 0.432 * sign], 0.008)
    for (let i = 0; i < 10; i++)
      motors.box(black, [0.017, 0.019, 0.161], [-0.079, 0.197 - i * 0.044, 0.428 * sign], 0.006)
  }
  const bank = motors.finish()
  bank.add(wheel)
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
    // The opaque casing hides the entire drive until the cover lifts.
    base.visible = coil.visible = bank.visible = s.lid > 0
    lid.position.set(-0.95 * s.spread, 1.69 * s.lid, 0)
    grille.position.set(-1.282 * s.grille, -0.36 * s.grille, 0)
    coil.position.set(-0.395 * s.coil, -0.09 * s.coil, 0)
    bank.position.set(0.535 * s.fans, 0.025 * s.fans, 0)
    base.position.set(1.71 * s.spread, 0.22 * s.spread, 0)
    wheel.rotation.x = s.rotation
    shadow.visible = s.closeUp > 0
    shadow.position.y = -0.74 - 0.35 * s.spread
    shadow.material.opacity = 0.49 * s.closeUp
    shadow.scale.x = 0.46 + 0.54 * s.spread
  }
  return { root, pose }
}
