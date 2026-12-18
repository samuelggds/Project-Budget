import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import {
  cargoTime,
  chapter,
  end,
  follow,
  ramp,
  renderRatio,
  stops,
  unitSequence,
} from '../src/modules/landing/components/cargo/timeline.ts'

test('every chapter has an ordered stop and a matching image for reduced motion', () => {
  assert.equal(stops.length, 4)
  stops.forEach((position, index) => {
    assert.equal(chapter(position), index)
    if (index > 0) assert.ok(position > stops[index - 1])
    const file = new URL('../public/bau/etapa-' + index + '.webp', import.meta.url)
    const image = readFileSync(file)
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
    assert.equal(image.toString('ascii', 12, 16), 'VP8X')
    assert.equal(image.readUIntLE(24, 3) + 1, 1856)
    assert.equal(image.readUIntLE(27, 3) + 1, 1600)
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
  assert.ok(opening.lid > opening.grille && opening.grille > opening.coil && opening.coil > opening.fans)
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

test('both close-ups show the intact T-800 before the camera moves on', () => {
  for (const time of [2.42, 4.14]) {
    const { closeUp, lid, grille, coil, fans, spread } = unitSequence(time)
    assert.equal(closeUp, 1)
    assert.deepEqual([lid, grille, coil, fans, spread], [0, 0, 0, 0, 0])
  }
})

test('the renderer retains native Full HD and 4K and limits supersampling on mobile', () => {
  assert.ok(renderRatio(1920, 1080, 1, false) >= 1)
  assert.equal(renderRatio(3840, 2160, 1, false), 1)
  assert.equal(renderRatio(390, 844, 3, true), 3)
  const ratio = renderRatio(1080, 1920, 3, true)
  assert.ok(1080 * 1920 * ratio ** 2 <= 3200001)
})
