import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { frameQueue } from '../src/modules/landing/components/cargo/frameQueue.ts'
import {
  cargoTime,
  chapter,
  end,
  follow,
  ramp,
  renderRatio,
  motionRatio,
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

test('wheel and touch smoothing preserve momentum across refresh rates', () => {
  for (const touch of [true, false]) {
    const advance = (fps) => {
      let state = { position: 0, speed: 0 }
      for (let i = 0; i < fps / 10; i++) {
        state = follow(state.position, state.speed, 0.75, 1000 / fps, touch)
      }
      return state
    }
    const baseline = advance(60)
    assert.ok(baseline.position > 0 && baseline.position < 0.75)
    assert.ok(baseline.speed > 0)
    for (const fps of [30, 90, 120]) {
      const result = advance(fps)
      assert.ok(Math.abs(result.position - baseline.position) < 1e-6)
      assert.ok(Math.abs(result.speed - baseline.speed) < 1e-6)
    }
  }
})

test('fast scrolls ease in, even after a stalled frame, and settle exactly in both directions', () => {
  for (const touch of [true, false]) {
    for (const [from, to] of [
      [0, end],
      [end, 0],
      [1, 2.1],
      [2.5, 2.65],
    ]) {
      const first = follow(from, 0, to, 16, touch)
      const second = follow(first.position, first.speed, to, 16, touch)
      assert.ok(Math.abs(first.position - from) < Math.abs(second.position - first.position))
      const stalled = follow(from, 0, to, 250, touch)
      assert.ok(Math.abs(stalled.position - from) < Math.abs(to - from) * 0.4)
      let state = second
      for (let i = 0; i < 40; i++) {
        const next = follow(state.position, state.speed, to, 16, touch)
        assert.ok(next.position >= Math.min(state.position, to))
        assert.ok(next.position <= Math.max(state.position, to))
        state = next
      }
      assert.deepEqual(state, { position: to, speed: 0 })
    }
  }
})

test('a direction change responds immediately and a closer target cannot be passed', () => {
  const first = follow(2.5, 0, 3.28, 30, false)
  const reverse = follow(first.position, first.speed, 2.4, 16, false)
  assert.ok(reverse.position < first.position && reverse.position > 2.4)
  assert.ok(reverse.speed < 0)
  const nearer = first.position + 0.001
  assert.deepEqual(follow(first.position, first.speed, nearer, 16, false), { position: nearer, speed: 0 })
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

test('motion keeps a bounded buffer on desktop and touch without reducing still quality', () => {
  for (const [w, h, dpr, touch] of [
    [1280, 720, 1, false],
    [1920, 1080, 1, false],
    [3840, 2160, 2, false],
    [390, 844, 3, true],
    [844, 390, 3, true],
    [768, 1024, 2, true],
  ]) {
    const moving = motionRatio(w, h, dpr, touch)
    const still = renderRatio(w, h, dpr, touch)
    assert.ok(moving > 0 && moving < still)
    assert.ok(w * h * moving ** 2 <= (touch ? 720001 : 1440001))
    assert.equal(moving, motionRatio(h, w, dpr, touch))
  }
})

test('the GPU queue is bounded, non-blocking and only lowers quality after persistent stalls', () => {
  const live = new Set()
  let busy = true
  const queue = frameQueue({
    SYNC_GPU_COMMANDS_COMPLETE: 1,
    TIMEOUT_EXPIRED: 2,
    fenceSync() {
      const token = {}
      live.add(token)
      return token
    },
    deleteSync(token) {
      assert.ok(live.delete(token))
    },
    clientWaitSync(token, flags, timeout) {
      assert.ok(live.has(token))
      assert.equal(flags, 0)
      assert.equal(timeout, 0)
      return busy ? 2 : 3
    },
  })
  for (let i = 0; i < 3; i++) {
    assert.ok(queue.canRender())
    queue.submitted()
  }
  assert.equal(queue.canRender(), false)
  assert.equal(queue.scale(), 1)
  busy = false
  assert.ok(queue.canRender())
  queue.submitted()
  assert.equal(live.size, 3)
  busy = true
  for (let i = 0; i < 10; i++) assert.equal(queue.canRender(), false)
  assert.equal(queue.scale(), 0.75)
  queue.clear()
  assert.equal(live.size, 0)
  assert.ok(queue.canRender())
  queue.submitted()
  queue.reset()
  assert.equal(queue.scale(), 1)
  assert.equal(live.size, 0)
})
