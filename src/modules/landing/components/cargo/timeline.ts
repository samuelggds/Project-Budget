export const stops = [0, 1, 2.06, 3.83]
export const end = 3.92
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function ramp(a: number, b: number, n: number) {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function chapter(p: number) {
  return p < 0.56 ? 0 : p < 1.61 ? 1 : p < 2.64 ? 2 : 3
}
export function follow(from: number, to: number, ms: number, coarse: boolean) {
  const delta = to - from
  if (Math.abs(delta) > 0.89) return to
  const tail = delta * Math.exp(-ms / (coarse ? 34 : 65))
  return Math.abs(tail) < 0.00045 ? to : to - tail
}
