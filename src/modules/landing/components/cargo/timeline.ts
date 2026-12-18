// Hold the cargo camera while the external unit comes forward, opens and closes.
const dock = 2.06
const detailDuration = 2.44
const midpoint = dock + detailDuration / 2
export const stops = [0, 1, midpoint, 3.83 + detailDuration]
export const end = 3.92 + detailDuration
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function ramp(a: number, b: number, n: number) {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function cargoTime(t: number) {
  if (t <= dock) return t
  return Math.max(dock, t - detailDuration)
}

export function unitSequence(t: number) {
  // Mirror the release order on reassembly, including when scrolling backwards.
  const step = midpoint - Math.abs(t - midpoint)
  return {
    closeUp: ramp(1.84, 2.47, step),
    spread: ramp(2.42, 3.14, step),
    lid: ramp(2.4, 2.91, step),
    grille: ramp(2.48, 3.02, step),
    fans: ramp(2.61, 3.11, step),
    coil: ramp(2.71, 3.15, step),
    rotation: 2 * Math.PI * (ramp(1.94, 2.97, t) + ramp(3.59, 4.62, t)),
  }
}

export function chapter(time: number) {
  const p = cargoTime(time)
  return p < 0.56 ? 0 : p < 1.61 ? 1 : p < 2.64 ? 2 : 3
}
export function follow(from: number, to: number, ms: number, coarse: boolean) {
  const delta = to - from
  if (Math.abs(delta) > 0.89) return to
  const tail = delta * Math.exp(-ms / (coarse ? 34 : 65))
  return Math.abs(tail) < 0.00045 ? to : to - tail
}
