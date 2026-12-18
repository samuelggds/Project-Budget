import { BoxGeometry, BufferGeometry, Group, Material, Mesh, PlaneGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Point = [number, number, number]

// Bake the fixed pieces of each moving assembly together. A rail with 40 slots
// costs the same number of draw calls as a solid rail.
export function assembly() {
  const group = new Group()
  const pieces = new Map<Material, BufferGeometry[]>()
  function add(g: BufferGeometry, m: Material, [x, y, z]: Point, yaw = 0, pitch = 0) {
    g.rotateX(pitch).rotateY(yaw).translate(x, y, z)
    if (!pieces.has(m)) pieces.set(m, [])
    pieces.get(m)!.push(g)
  }
  function box(material: Material, [w, h, d]: Point, position: Point, radius = 0) {
    const shape = radius
      ? new RoundedBoxGeometry(w, h, d, radius < 0.02 ? 1 : 2, radius)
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
  return { add, box, panel, finish }
}
