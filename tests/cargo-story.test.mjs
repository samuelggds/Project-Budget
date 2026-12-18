import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { chapter, end, follow, ramp, stops } from '../src/modules/landing/components/cargo/timeline.ts'

test('every chapter has an ordered stop and a matching image for reduced motion', () => {
  assert.equal(stops.length, 4)
  stops.forEach((position, index) => {
    assert.equal(chapter(position), index)
    if (index > 0) assert.ok(position > stops[index - 1])
    const file = new URL('../public/bau/etapa-' + index + '.webp', import.meta.url)
    assert.equal(readFileSync(file).toString('ascii', 8, 12), 'WEBP')
  })
  assert.equal(chapter(end), 3)
  assert.ok(stops.at(-1) <= end)
})

test('individual parts stop moving outside their assembly interval', () => {
  assert.equal(ramp(1, 2, 0), 0)
  assert.equal(ramp(1, 2, 1.5), 0.5)
  assert.equal(ramp(1, 2, 3), 1)
})

test('camera smoothing depends on elapsed time at 60 and 120 Hz', () => {
  for (const touch of [true, false]) {
    const advance = (fps) => {
      let position = 0
      for (let i = 0; i < fps / 10; i++) position = follow(position, 0.75, 1000 / fps, touch)
      return position
    }
    assert.ok(Math.abs(advance(60) - advance(120)) < 1e-6)
    assert.ok(advance(60) > 0 && advance(60) < 0.75)
  }
})
test('reversals converge without overshoot and large jumps land at once', () => {
  let position = follow(0, 0.6, 16, false)
  for (let i = 0; i < 60; i++) {
    const next = follow(position, 0, 16, false)
    assert.ok(next >= 0 && next <= position)
    position = next
  }
  assert.equal(position, 0)
  assert.equal(follow(0, end, 16, false), end)
  assert.equal(follow(end, 0, 16, true), 0)
})
