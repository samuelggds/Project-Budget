import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { buildCargo } from './cargoModel'
import { frameQueue } from './frameQueue'
import { cargoTime, mix, ramp, unitSequence, renderRatio, motionRatio } from './timeline'

export function createScene(canvas: HTMLCanvasElement, logo: HTMLImageElement | null) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  const queue = frameQueue(gl)
  const scene = new Scene()
  const camera = new PerspectiveCamera(36, 1, 0.18, 45)
  const key = new DirectionalLight(0xfffcf4, 2)
  key.position.set(4, 7, 4)
  const rim = new DirectionalLight(0xc0e7ff, 1.22)
  rim.position.set(-3, 3, -5)
  const body = buildCargo(logo)
  scene.add(new HemisphereLight(0xe2f4ff, 0xa6bee5, 1.64), key, rim, body.root)
  let w = 1,
    h = 1,
    stillScale = 1,
    movingScale = 1
  function resize(width: number, height: number) {
    queue.reset()
    w = width
    h = height
    const touch = matchMedia('(pointer: coarse)').matches
    stillScale = renderRatio(w, h, devicePixelRatio || 1, touch)
    movingScale = motionRatio(w, h, devicePixelRatio || 1, touch)
    camera.aspect = w / h
  }
  function render(time: number, portrait: boolean, moving: boolean) {
    const ratio = moving ? movingScale * queue.scale() : stillScale
    const width = Math.round(w * ratio)
    const height = Math.round(h * ratio)
    if (width !== canvas.width || height !== canvas.height) renderer.setSize(width, height, false)
    const p = cargoTime(time)
    const sequence = unitSequence(time)
    const { closeUp, spread } = sequence
    const { roof, sides, front, evaporator, unit, rear, doors, floor, shadow, air } = body
    const open = ramp(0, 0.98, p)
    const walls = open - ramp(1.08, 1.61, p)
    const lid = open - ramp(1.36, 1.78, p)
    const ends = open - ramp(1.02, 1.46, p)
    const machine = open - ramp(1.69, 2.06, p)
    floor.position.y = -0.65 * (open - ramp(1.04, 1.34, p))
    shadow.position.y = floor.position.y - 0.53
    shadow.material.opacity = 0.57 - 0.19 * open + 0.19 * ramp(1.11, 1.79, p)
    for (const [i, sign] of [-1, 1].entries()) {
      sides[i].position.set(0, 0.18 * walls, sign * 1.48 * walls)
      doors[i].rotation.y = -sign * 2.23 * ramp(2.47, 2.95, p)
    }
    front.position.x = -1.04 * ends
    rear.position.x = 0.92 * ends
    evaporator.visible = lid > 0 || p > 2.47
    evaporator.position.x = -0.46 * ends
    unit.root.position.set(-3.315 - 1.04 * ends - 1.36 * machine, 2.044, 0)
    unit.root.visible = p < 2.81
    if (unit.root.visible) unit.pose(sequence)
    // Slide the truck out of shot while the lens follows the condenser.
    body.cargo.position.x = 8.2 * closeUp
    body.cargo.visible = closeUp < 1
    roof.position.y = 1.74 * lid
    air.visible = p > 2.73
    air.material.opacity = 0.95 * ramp(2.73, 3.13, p)
    air.material.map!.offset.x = -(p - 2.73) * 1.6

    // Rotate to face the doors before passing through the opening.
    const spin = ramp(2.09, 2.94, p)
    const enter = ramp(2.94, 3.85, p)
    const yaw = mix(
      -0.76 + 0.15 * open - 0.5 * ramp(1.05, 2, p) + (Math.PI / 2 + 1.11) * spin,
      -1.107 + 0.298 * spread,
      closeUp,
    )
    const angle = mix(
      0.23 + 0.16 * open - 0.24 * ramp(1.2, 2, p) - 0.15 * spin,
      0.128 + 0.19 * spread,
      closeUp,
    )
    const focus = ramp(1.5, 2.05, p) - ramp(2.12, 2.56, p)
    const exploded = open - ramp(1.18, 1.95, p)
    const orbit = ramp(2.12, 2.4, p) - ramp(2.4, 2.84, p)
    const cargoX =
      -0.22 -
      0.42 * open -
      1.15 * focus +
      0.64 * spin -
      0.51 * exploded -
      0.21 * (1 - open) +
      0.34 * orbit
    const cargoY = 1.13 + 0.57 * open - 0.61 * ramp(1, 1.9, p) + 0.4 * focus + 0.25 * spin
    const targetX = mix(cargoX, unit.root.position.x - 0.095 * spread, closeUp)
    // The cover rises before the other layers separate. Follow it to clear the header and actions.
    const lift = sequence.lid - spread
    const targetY = mix(cargoY, 2.044 + 0.305 * spread + 0.56 * lift, closeUp)
    const wide = portrait ? 0.899 : 0.55
    const high = portrait ? 0.405 : 0.645
    const cargoScale = Math.min(
      (w * wide) / (7.2 + 3.15 * exploded - 0.23 * focus + 0.38 * orbit),
      (h * high) / (4.8 + 3.62 * exploded),
    )
    const detailScale = Math.min(
      (w * wide) / (2.32 + 2.18 * spread),
      (h * high) / (1.65 + 1.78 * spread + 0.42 * lift),
    )
    // A constant relative zoom keeps the unit centred as it comes into view.
    const scale = cargoScale * (detailScale / cargoScale) ** closeUp
    const distance = mix(18, 10, closeUp) * Math.exp(-2.18 * enter)
    const focal = mix(
      scale * mix(18, 10, closeUp),
      Math.min(w * (portrait ? 1.04 : 0.66), h * (portrait ? 0.455 : 0.99)),
      enter,
    )
    camera.fov = (Math.atan(h / (2 * focal)) * 360) / Math.PI
    // Off-axis projection leaves space for the copy without skewing the model.
    const cx = portrait ? 0.5 : 0.703
    const cy = portrait ? 0.628 : 0.51
    camera.setViewOffset(w, h, w * (0.5 - cx), h * (0.5 - cy), w, h)
    camera.position.set(
      targetX + Math.sin(yaw) * Math.cos(angle) * distance,
      targetY + Math.sin(angle) * distance,
      Math.cos(yaw) * Math.cos(angle) * distance,
    )
    camera.lookAt(targetX, targetY, 0)
    renderer.render(scene, camera)
    if (moving) queue.submitted()
    else queue.clear()
  }
  function dispose() {
    queue.clear()
    const materials = new Set<MeshBasicMaterial>()
    body.root.traverse((node) => {
      if (node instanceof Mesh) {
        node.geometry.dispose()
        materials.add(node.material)
      }
    })
    const maps = new Set([...materials].map((m) => m.map))
    materials.forEach((m) => m.dispose())
    maps.forEach((t) => t?.dispose())
    renderer.dispose()
  }
  return { render, canRender: queue.canRender, resize, dispose }
}
