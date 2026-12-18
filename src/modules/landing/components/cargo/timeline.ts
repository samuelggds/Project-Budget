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
    closeUp: ramp(1.78, 2.39, step),
    spread: ramp(2.45, 3.16, step),
    lid: ramp(2.45, 3.04, step),
    grille: ramp(2.51, 3.09, step),
    coil: ramp(2.58, 3.14, step),
    fans: ramp(2.65, 3.17, step),
    rotation: 2 * Math.PI * ramp(2.45, 4.11, t),
  }
}

export function chapter(time: number) {
  const p = cargoTime(time)
  return p < 0.56 ? 0 : p < 1.61 ? 1 : p < 2.64 ? 2 : 3
}

// Exact critically damped spring, in timeline units and milliseconds.
// Keep velocity between wheel ticks. A change of direction must respond immediately.
export function follow(from: number, speed: number, to: number, elapsed: number, touch: boolean) {
  const dt = Math.min(36, Math.max(0, elapsed))
  const omega = touch ? 0.035 : 0.026
  const delta = to - from
  const v = speed * delta > 0 ? speed : 0
  const decay = Math.exp(-omega * dt)
  const a = omega * delta - v
  const remaining = (delta + a * dt) * decay
  if (Math.abs(remaining) < 0.00025 || remaining * delta <= 0) return { position: to, speed: 0 }
  return { position: to - remaining, speed: (v + a * omega * dt) * decay }
}

// Supersample low-density displays. Keep high-DPI canvases within the GPU budget.
export function renderRatio(width: number, height: number, dpr: number, touch: boolean) {
  const budget = touch ? 3_200_000 : 3840 * 2160
  return Math.min(Math.max(dpr, 1.4), touch ? 3 : 2, Math.sqrt(budget / Math.max(1, width * height)))
}

// Keep antialiased edges while moving. Limit high-DPI overdraw and leave the
// original resolution for the final frame.
export function motionRatio(width: number, height: number, dpr: number, touch: boolean) {
  const budget = touch ? 720_000 : 1_440_000
  const scale = Math.min(Math.max(1, dpr), touch ? 1.6 : 1.25)
  return Math.min(scale, Math.sqrt(budget / Math.max(1, width * height)))
}
