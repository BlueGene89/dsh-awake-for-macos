/**
 * Follow DSH Session reading records, reconnecting with exponential backoff.
 *
 * A stream that emits a baseline and immediately ends is treated as a failed
 * connection: the delay grows instead of resetting to one second. The delay
 * resets only after a connection stayed up for a while or delivered a change.
 */

export function waitForAbortable(ms, signal) {
  return new Promise((resolve) => {
    let timer
    const done = () => {
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', done)
      resolve()
    }
    timer = setTimeout(done, ms)
    timer.unref?.()
    if (signal?.aborted) done()
    else signal?.addEventListener?.('abort', done, { once: true })
  })
}

export async function followReadStates({
  follow,
  signal,
  onFrame,
  warn = () => {},
  wait = waitForAbortable,
  now = Date.now,
  initialMs = 1000,
  maxMs = 30000,
  stableMs = 5000,
}) {
  let delay = initialMs
  while (!signal?.aborted) {
    let connectedAt = 0
    let sawChange = false
    try {
      for await (const frame of follow(signal)) {
        if (signal?.aborted) break
        if (frame?.type === 'baseline') connectedAt = now()
        else if (frame?.type === 'changed') sawChange = true
        onFrame(frame)
      }
      if (!signal?.aborted) warn('session read-state stream ended; reconnecting')
    } catch (error) {
      if (!signal?.aborted) {
        warn(`session read-state stream failed: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    if (signal?.aborted) break
    if (sawChange || (connectedAt > 0 && now() - connectedAt >= stableMs)) delay = initialMs
    await wait(delay, signal)
    delay = Math.min(delay * 2, maxMs)
  }
}
