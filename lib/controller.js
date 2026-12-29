/**
 * The wake-lock controller.
 *
 * Owns one `caffeinate -w <host pid>` child process, a small activity snapshot,
 * and the grace timer for task mode. All state lives in this closure so
 * disposing the plugin releases everything. The controller has no DSH imports,
 * which lets tests drive it with a fake spawn and tiny grace windows.
 */
import { spawn as nodeSpawn } from 'node:child_process'

export const EXECUTABLE = '/usr/bin/caffeinate'
export const MODE_VALUES = Object.freeze(['off', 'always', 'task'])
export const DEFAULT_CONFIG = Object.freeze({ mode: 'off', allowDisplaySleep: false, graceSeconds: 60 })

export function normalizeMode(value) {
  return MODE_VALUES.includes(value) ? value : 'off'
}

export function normalizeGraceSeconds(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return DEFAULT_CONFIG.graceSeconds
  return Math.min(300, Math.max(0, n))
}

/**
 * `-d` keeps the display on (which also holds off the screensaver and the
 * lock that follows); `-i -s` keep the system awake. `-w` ends caffeinate when
 * the DSH host process exits, so a crash cannot leave an orphan assertion.
 */
export function caffeinateArgs(allowDisplaySleep, hostPid) {
  const args = []
  if (!allowDisplaySleep) args.push('-d')
  args.push('-i', '-s', '-w', String(hostPid))
  return args
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

export function createAwakeController(options = {}) {
  const platform = options.platform ?? process.platform
  const supported = platform === 'darwin'
  const spawn = options.spawn ?? nodeSpawn
  const hostPid = options.pid ?? process.pid
  const log = typeof options.log === 'function' ? options.log : () => {}
  const now = options.now ?? Date.now
  const setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms))
  const clearTimer = options.clearTimer ?? ((id) => clearTimeout(id))

  let config = {
    mode: normalizeMode(options.config?.mode ?? DEFAULT_CONFIG.mode),
    allowDisplaySleep: options.config?.allowDisplaySleep === true,
    graceSeconds: normalizeGraceSeconds(options.config?.graceSeconds ?? DEFAULT_CONFIG.graceSeconds),
  }
  let lastMode = config.mode === 'off' ? 'task' : config.mode
  let appliedMode = null
  let activity = { runningAgents: 0, liveJobs: 0, queuedMessages: 0 }

  let child = null
  let childKey = null
  let childPid = null
  let childClosing = false
  let helperError = ''
  let graceTimer = null
  let graceUntil = 0
  let graceArmedSeconds = null
  let disposed = false

  const isBusy = () => activity.runningAgents > 0 || activity.liveJobs > 0 || activity.queuedMessages > 0

  function cancelGrace() {
    if (graceTimer !== null) {
      clearTimer(graceTimer)
      graceTimer = null
    }
    graceUntil = 0
    graceArmedSeconds = null
  }

  /** Ask the current caffeinate to exit; keep tracking it until its real exit event. */
  function stopChild() {
    const proc = child
    if (proc === null || proc === undefined || childClosing) return
    childClosing = true
    helperError = ''
    try {
      proc.kill('SIGTERM')
    } catch {
      /* already gone */
    }
    // Escalate to SIGKILL only if the process has not exited after two seconds.
    const escalate = setTimer(() => {
      if (child === proc && proc.exitCode === null) {
        try {
          proc.kill('SIGKILL')
        } catch {
          /* already gone */
        }
      }
    }, 2000)
    if (escalate && typeof escalate.unref === 'function') escalate.unref()
    log('info', 'caffeinate stopping')
  }

  function ensureChild() {
    if (!supported || disposed) return
    const key = config.allowDisplaySleep ? 'i' : 'di'
    if (child !== null) {
      if (childKey === key) return
      // Display preference changed. Wait for the old process's exit event;
      // the exit handler re-enters evaluate() and starts the replacement.
      stopChild()
      return
    }
    const args = caffeinateArgs(config.allowDisplaySleep, hostPid)
    let proc
    try {
      proc = spawn(EXECUTABLE, args, { stdio: ['ignore', 'ignore', 'pipe'], detached: false })
    } catch (error) {
      helperError = errorMessage(error)
      log('warn', `caffeinate spawn failed: ${helperError}`)
      return
    }
    if (proc === null || proc === undefined) {
      helperError = 'caffeinate could not be started'
      return
    }
    let stderrTail = ''
    child = proc
    childKey = key
    childPid = proc.pid ?? null
    helperError = ''
    try {
      proc.stderr?.on?.('data', (chunk) => {
        stderrTail = (stderrTail + String(chunk)).slice(-2048)
      })
    } catch {
      /* stderr is diagnostics only */
    }
    proc.on?.('error', (error) => {
      if (child !== proc) return
      const wasClosing = childClosing
      child = null
      childKey = null
      childPid = null
      childClosing = false
      if (!wasClosing) {
        helperError = errorMessage(error)
        log('warn', `caffeinate error: ${helperError}`)
      }
    })
    proc.on?.('exit', (code, signal) => {
      if (child !== proc) return
      const wasClosing = childClosing
      const tail = stderrTail.trim()
      child = null
      childKey = null
      childPid = null
      childClosing = false
      if (!wasClosing) {
        helperError = tail !== '' ? tail.slice(-500) : `caffeinate exited (${signal ?? `code ${code}`})`
        log('warn', helperError)
      }
      if (!disposed) evaluate()
    })
    log('info', `caffeinate started (${args.join(' ')})`)
  }

  function onGraceElapsed() {
    graceTimer = null
    graceUntil = 0
    graceArmedSeconds = null
    if (disposed) return
    if (config.mode === 'task' && !isBusy()) stopChild()
  }

  function armGrace() {
    const ms = Math.round(config.graceSeconds * 1000)
    graceArmedSeconds = config.graceSeconds
    graceUntil = now() + ms
    graceTimer = setTimer(onGraceElapsed, ms)
    if (graceTimer && typeof graceTimer.unref === 'function') graceTimer.unref()
  }

  function evaluate() {
    if (disposed) return
    if (!supported) {
      cancelGrace()
      stopChild()
      return
    }
    const mode = config.mode
    const modeChanged = appliedMode !== mode
    appliedMode = mode
    const busy = isBusy()

    if (mode === 'off') {
      cancelGrace()
      stopChild()
      return
    }
    if (mode === 'always') {
      cancelGrace()
      ensureChild()
      return
    }

    // task mode: hold while any agent / background job is running.
    if (busy) {
      cancelGrace()
      ensureChild()
      return
    }

    // Switching from "always" to "task" while already idle must not leave the
    // old always-on child behind for a fresh grace window.
    if (modeChanged) {
      cancelGrace()
      stopChild()
      return
    }

    // A grace countdown already running: keep it unless the configured delay
    // changed, in which case re-arm from now with the new value. A pending
    // intentional restart (childClosing) is resumed by the exit handler.
    if (graceTimer !== null) {
      if (config.graceSeconds <= 0) {
        cancelGrace()
        stopChild()
        return
      }
      if (graceArmedSeconds !== config.graceSeconds) {
        cancelGrace()
        armGrace()
      }
      ensureChild()
      return
    }

    if (child !== null) {
      if (childClosing) return // released; wait for its exit event
      // Task just ended: arm the grace timer once, then keep the remaining time.
      if (config.graceSeconds <= 0) {
        stopChild()
        return
      }
      armGrace()
      ensureChild()
      return
    }
    cancelGrace()
  }

  function phase() {
    if (!supported) return 'unsupported'
    if (config.mode === 'off') return 'off'
    const running = child !== null && !childClosing
    if (config.mode === 'always') {
      if (running) return 'always'
      if (child !== null) return 'starting'
      return helperError !== '' ? 'error' : 'starting'
    }
    if (isBusy()) {
      if (running) return 'task'
      if (child !== null) return 'starting'
      return helperError !== '' ? 'error' : 'starting'
    }
    if (graceTimer !== null) return 'grace'
    if (running) return 'task'
    if (child !== null) return 'idle'
    if (helperError !== '') return 'error'
    return 'idle'
  }

  function snapshot() {
    const busy = isBusy()
    return {
      platform,
      supported,
      mode: config.mode,
      lastMode,
      allowDisplaySleep: config.allowDisplaySleep,
      graceSeconds: config.graceSeconds,
      runningAgents: activity.runningAgents,
      liveJobs: activity.liveJobs,
      queuedMessages: activity.queuedMessages,
      busy,
      holding: child !== null && !childClosing,
      phase: phase(),
      graceRemainingMs: graceTimer !== null ? Math.max(0, graceUntil - now()) : 0,
      helperPid: child !== null ? childPid : null,
      helperError: helperError || null,
    }
  }

  function setConfig(next) {
    if (next && typeof next === 'object') {
      if ('mode' in next) config.mode = normalizeMode(next.mode)
      if ('allowDisplaySleep' in next) config.allowDisplaySleep = next.allowDisplaySleep === true
      if ('graceSeconds' in next) config.graceSeconds = normalizeGraceSeconds(next.graceSeconds)
    }
    if (config.mode !== 'off') lastMode = config.mode
    evaluate()
    return snapshot()
  }

  function setActivity(next) {
    const agents = Number(next?.runningAgents)
    const jobs = Number(next?.liveJobs)
    const queued = Number(next?.queuedMessages)
    activity = {
      runningAgents: Number.isFinite(agents) && agents > 0 ? Math.floor(agents) : 0,
      liveJobs: Number.isFinite(jobs) && jobs > 0 ? Math.floor(jobs) : 0,
      queuedMessages: Number.isFinite(queued) && queued > 0 ? Math.floor(queued) : 0,
    }
    evaluate()
    return snapshot()
  }

  function dispose() {
    disposed = true
    cancelGrace()
    stopChild()
  }

  return { setConfig, setActivity, snapshot, dispose }
}
