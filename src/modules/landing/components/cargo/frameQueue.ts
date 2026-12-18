// A GPU may still be drawing several earlier scroll positions even if
// requestAnimationFrame runs at display rate. Never wait synchronously for it.
export function frameQueue(gl: WebGL2RenderingContext) {
  const pending: WebGLSync[] = []
  let misses = 0
  const threshold = 6

  function canRender() {
    if (pending.length < 3) return true
    if (gl.clientWaitSync(pending[0], 0, 0) === gl.TIMEOUT_EXPIRED) {
      misses = Math.min(threshold, misses + 1)
      return false
    }
    gl.deleteSync(pending.shift()!)
    // Ignore isolated stalls. After sustained pressure, keep the lighter
    // buffer until resize so its dimensions don't oscillate during a gesture.
    if (misses < threshold) misses = Math.max(0, misses - 1)
    return true
  }

  function submitted() {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (sync) pending.push(sync)
  }

  function clear() {
    for (const sync of pending) gl.deleteSync(sync)
    pending.length = 0
  }

  function reset() {
    clear()
    misses = 0
  }

  return { canRender, submitted, clear, reset, scale: () => (misses === threshold ? 0.75 : 1) }
}
