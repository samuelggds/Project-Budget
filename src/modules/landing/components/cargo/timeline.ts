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
    closeUp: ramp(1.84, 2.34, step),
    spread: ramp(2.49, 3.14, step),
    lid: ramp(2.51, 2.98, step),
    grille: ramp(2.55, 3.02, step),
    coil: ramp(2.61, 3.11, step),
    fans: ramp(2.71, 3.15, step),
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

// Supersample low-density displays. Keep high-DPI canvases within the GPU budget.
export function renderRatio(width: number, height: number, dpr: number, touch: boolean) {
  const budget = touch ? 3_200_000 : 3840 * 2160
  return Math.min(Math.max(dpr, 1.4), touch ? 3 : 2, Math.sqrt(budget / Math.max(1, width * height)))
}
