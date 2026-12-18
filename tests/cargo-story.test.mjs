import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import {
  cargoTime,
  chapter,
  end,
  follow,
  ramp,
  stops,
  unitSequence,
} from '../src/modules/landing/components/cargo/timeline.ts'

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

test('the equipment shortcut displays all the internal parts before the cargo rotates', () => {
  const detail = stops[2]
  const pose = unitSequence(detail)
  assert.equal(chapter(detail), 2)
  for (const key of ['closeUp', 'lid', 'grille', 'fans', 'coil', 'spread']) {
    assert.equal(pose[key], 1, key)
    assert.equal(unitSequence(stops[1])[key], 0, key)
    assert.equal(unitSequence(stops[3])[key], 0, key)
  }
  assert.equal(cargoTime(detail - 1), cargoTime(detail + 1))
  assert.ok(cargoTime(stops[3]) > cargoTime(detail))
})

test('the cover opens before the fan bank, and all layers retrace their path to reassemble', () => {
  const opening = unitSequence(stops[2] - 0.55)
  assert.ok(opening.lid > opening.grille && opening.grille > opening.fans && opening.fans > opening.coil)
  for (let i = 0; i < 150; i++) {
    const before = unitSequence(stops[2] - i / 100)
    const after = unitSequence(stops[2] + i / 100)
    for (const key of ['closeUp', 'lid', 'grille', 'fans', 'coil', 'spread']) {
      assert.ok(Math.abs(before[key] - after[key]) < 1e-10, key)
      assert.ok(before[key] >= 0 && before[key] <= 1)
    }
  }
})

test('the cargo camera stays continuous throughout the extra sequence', () => {
  let previous = 0
  for (let t = 0; t < end; t += 0.01) {
    const current = cargoTime(t)
    assert.ok(current >= previous && current - previous < 0.010001)
    previous = current
  }
  assert.equal(cargoTime(0), 0)
  assert.ok(Math.abs(cargoTime(end) - 3.92) < 1e-10)
})
