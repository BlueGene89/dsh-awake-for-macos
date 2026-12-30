import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import {
  createAwakeController,
  caffeinateArgs,
  normalizeGraceSeconds,
  normalizeMode,
  DEFAULT_RETRY_MS,
  MAX_RETRY_MS,
  STABLE_HELPER_MS,
} from '../lib/controller.js'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

class FakeChild extends EventEmitter {
  constructor(exe, args, options, pid) {
    super()
    this.exe = exe
    this.args = args
    this.options = options
    this.pid = pid
    this.exitCode = null
    this.killed = false
    this.killSignals = []
    this.stderr = new EventEmitter()
    this.autoExit = true
  }

  kill(signal = 'SIGTERM') {
    if (this.exitCode !== null) return false
    this.killed = true
    this.killSignals.push(signal)
    if (this.autoExit) this.finish(0, signal)
    return true
  }

  finish(code = 0, signal = null) {
    if (this.exitCode !== null) return
    this.exitCode = code
    this.emit('exit', code, signal)
  }
}

function setup(overrides = {}, { autoExit = true } = {}) {
  const spawned = []
  const spawn = (exe, args, options) => {
    const child = new FakeChild(exe, args, options, 6000 + spawned.length)
    child.autoExit = autoExit
    spawned.push(child)
    return child
  }
  const controller = createAwakeController({
    platform: 'darwin',
    pid: 4242,
    spawn,
    log: () => {},
    ...overrides,
  })
  return { controller, spawned }
}

test('helper argument builders and normalizers', () => {
  assert.deepEqual(caffeinateArgs(false, 4242), ['-d', '-i', '-s', '-w', '4242'])
  assert.deepEqual(caffeinateArgs(true, 4242), ['-i', '-s', '-w', '4242'])
  assert.equal(normalizeMode('always'), 'always')
  assert.equal(normalizeMode('bogus'), 'off')
  assert.equal(normalizeGraceSeconds(-3), 0)
  assert.equal(normalizeGraceSeconds(9999), 300)
  assert.equal(normalizeGraceSeconds('x'), 60)
  assert.equal(DEFAULT_RETRY_MS, 1000)
  assert.equal(MAX_RETRY_MS, 30000)
  assert.equal(STABLE_HELPER_MS, 10000)
})

test('off mode never spawns and unsupported platforms stay inactive', () => {
  const { controller, spawned } = setup()
  assert.equal(controller.snapshot().phase, 'off')
  assert.equal(spawned.length, 0)

  const other = setup({ platform: 'linux' })
  other.controller.setConfig({ mode: 'always' })
  assert.equal(other.controller.snapshot().phase, 'unsupported')
  assert.equal(other.controller.snapshot().holding, false)
  assert.equal(other.spawned.length, 0)
})

test('always mode holds caffeinate tied to the host pid and restarts when display policy changes', () => {
  const { controller, spawned } = setup()
  controller.setConfig({ mode: 'always' })
  assert.equal(controller.snapshot().holding, true)
  assert.equal(controller.snapshot().phase, 'always')
  assert.equal(spawned.length, 1)
  assert.equal(spawned[0].exe, '/usr/bin/caffeinate')
  assert.deepEqual(spawned[0].args, ['-d', '-i', '-s', '-w', '4242'])

  controller.setConfig({ allowDisplaySleep: true })
  assert.equal(spawned.length, 2)
  assert.equal(spawned[0].killed, true)
  assert.deepEqual(spawned[1].args, ['-i', '-s', '-w', '4242'])
  assert.equal(controller.snapshot().holding, true)

  controller.setConfig({ mode: 'off' })
  assert.equal(spawned[1].killed, true)
  assert.equal(controller.snapshot().holding, false)
  assert.equal(controller.snapshot().phase, 'off')
})

test('task mode arms a single grace timer after activity ends and cancels it on new activity', async () => {
  const { controller, spawned } = setup()
  controller.setConfig({ mode: 'task', graceSeconds: 0.04 })
  assert.equal(controller.snapshot().phase, 'idle')
  assert.equal(spawned.length, 0)

  controller.setActivity({ runningAgents: 1 })
  assert.equal(controller.snapshot().phase, 'task')
  assert.equal(controller.snapshot().holding, true)
  assert.equal(spawned.length, 1)

  controller.setActivity({ runningAgents: 0 })
  assert.equal(controller.snapshot().phase, 'grace')
  assert.equal(controller.snapshot().holding, true)
  assert.ok(controller.snapshot().graceRemainingMs > 0)

  // Repeated resync ticks while in grace must not restart the countdown.
  await sleep(10)
  const remainingEarlier = controller.snapshot().graceRemainingMs
  controller.setActivity({ runningAgents: 0 })
  assert.ok(controller.snapshot().graceRemainingMs <= remainingEarlier)

  // Activity returning during grace cancels the release.
  controller.setActivity({ liveJobs: 1 })
  assert.equal(controller.snapshot().phase, 'task')
  assert.equal(spawned[0].killed, false)
  controller.setActivity({ liveJobs: 0 })
  assert.equal(controller.snapshot().phase, 'grace')

  await sleep(90)
  assert.equal(controller.snapshot().holding, false)
  assert.equal(spawned[0].killed, true)
  assert.equal(controller.snapshot().phase, 'idle')

  controller.setActivity({ runningAgents: 1 })
  assert.equal(spawned.length, 2)
  controller.dispose()
  assert.equal(spawned[1].killed, true)
})

test('switching from always to task while idle releases immediately, not after a new grace window', () => {
  const { controller, spawned } = setup()
  controller.setConfig({ mode: 'always' })
  assert.equal(spawned.length, 1)
  controller.setConfig({ mode: 'task', graceSeconds: 120 })
  assert.equal(controller.snapshot().holding, false)
  assert.equal(controller.snapshot().phase, 'idle')
  assert.equal(spawned[0].killed, true)
})

test('switching from always to task while busy keeps the existing lock', () => {
  const { controller, spawned } = setup()
  controller.setActivity({ runningAgents: 1 })
  controller.setConfig({ mode: 'always' })
  assert.equal(spawned.length, 1)
  controller.setConfig({ mode: 'task', graceSeconds: 120 })
  assert.equal(controller.snapshot().phase, 'task')
  assert.equal(controller.snapshot().holding, true)
  assert.equal(spawned.length, 1)
  assert.equal(spawned[0].killed, false)
  controller.dispose()
})

test('allowDisplaySleep changes during a task grace window restart caffeinate without losing the countdown', async () => {
  const { controller, spawned } = setup()
  controller.setConfig({ mode: 'task', graceSeconds: 0.08 })
  controller.setActivity({ runningAgents: 1 })
  controller.setActivity({ runningAgents: 0 })
  assert.equal(controller.snapshot().phase, 'grace')
  assert.ok(controller.snapshot().graceRemainingMs > 0)
  controller.setConfig({ allowDisplaySleep: true })
  assert.equal(spawned.length, 2)
  assert.equal(spawned[0].killed, true)
  assert.equal(controller.snapshot().phase, 'grace')
  await sleep(130)
  assert.equal(controller.snapshot().holding, false)
  assert.equal(spawned[1].killed, true)
})

test('changing graceSeconds during an active grace re-arms the timer, and zero releases immediately', () => {
  const { controller, spawned } = setup()
  controller.setConfig({ mode: 'task', graceSeconds: 1 })
  controller.setActivity({ runningAgents: 1 })
  controller.setActivity({ runningAgents: 0 })
  assert.equal(controller.snapshot().phase, 'grace')

  controller.setConfig({ graceSeconds: 0 })
  assert.equal(controller.snapshot().holding, false)
  assert.equal(controller.snapshot().phase, 'idle')
  assert.equal(spawned[0].killed, true)
})

test('increasing graceSeconds during grace moves the deadline later instead of keeping the old timer', async () => {
  const { controller, spawned } = setup()
  controller.setConfig({ mode: 'task', graceSeconds: 0.15 })
  controller.setActivity({ runningAgents: 1 })
  controller.setActivity({ runningAgents: 0 })
  assert.equal(controller.snapshot().phase, 'grace')

  await sleep(60)
  controller.setConfig({ graceSeconds: 0.4 })
  assert.equal(controller.snapshot().phase, 'grace')
  assert.ok(controller.snapshot().graceRemainingMs > 300)

  // The original 150 ms deadline has passed, but the re-armed timer has not.
  await sleep(200)
  assert.equal(controller.snapshot().phase, 'grace')
  assert.equal(controller.snapshot().holding, true)
  assert.equal(spawned[0].killed, false)

  await sleep(380)
  assert.equal(controller.snapshot().holding, false)
  assert.equal(controller.snapshot().phase, 'idle')
  assert.equal(spawned[0].killed, true)
})

test('display policy switch waits for the old caffeinate exit event before spawning the replacement', () => {
  const { controller, spawned } = setup({}, { autoExit: false })
  controller.setConfig({ mode: 'always' })
  assert.equal(spawned.length, 1)
  const first = spawned[0]

  controller.setConfig({ allowDisplaySleep: true })
  assert.deepEqual(first.killSignals, ['SIGTERM'])
  assert.equal(spawned.length, 1) // no replacement until the old process exits
  assert.equal(controller.snapshot().holding, false)
  assert.equal(controller.snapshot().phase, 'starting')

  // A resync while the old process is still terminating must not start a duplicate.
  controller.setActivity({ runningAgents: 0 })
  assert.equal(spawned.length, 1)

  first.finish(0, 'SIGTERM')
  assert.equal(spawned.length, 2)
  assert.deepEqual(spawned[1].args, ['-i', '-s', '-w', '4242'])
  assert.equal(controller.snapshot().holding, true)
  assert.equal(controller.snapshot().phase, 'always')

  controller.dispose()
  assert.deepEqual(spawned[1].killSignals, ['SIGTERM'])
  spawned[1].finish(0, 'SIGTERM')
})

test('switching policy during task grace waits for the exit event and keeps the grace window alive', () => {
  const { controller, spawned } = setup({}, { autoExit: false })
  controller.setConfig({ mode: 'task', graceSeconds: 5 })
  controller.setActivity({ runningAgents: 1 })
  controller.setActivity({ runningAgents: 0 })
  assert.equal(controller.snapshot().phase, 'grace')

  controller.setConfig({ allowDisplaySleep: true })
  assert.equal(spawned.length, 1)
  assert.equal(controller.snapshot().holding, false)
  assert.equal(controller.snapshot().phase, 'grace')

  spawned[0].finish(0, 'SIGTERM')
  assert.equal(spawned.length, 2)
  assert.deepEqual(spawned[1].args, ['-i', '-s', '-w', '4242'])
  assert.equal(controller.snapshot().holding, true)
  assert.equal(controller.snapshot().phase, 'grace')
  controller.dispose()
  spawned[1].finish(0, 'SIGTERM')
})

test('turning off while the old process is still closing never spawns a replacement after it exits', () => {
  const { controller, spawned } = setup({}, { autoExit: false })
  controller.setConfig({ mode: 'always' })
  controller.setConfig({ allowDisplaySleep: true })
  assert.equal(spawned.length, 1)
  controller.setConfig({ mode: 'off' })
  spawned[0].finish(0, 'SIGTERM')
  assert.equal(spawned.length, 1)
  assert.equal(controller.snapshot().holding, false)
  assert.equal(controller.snapshot().phase, 'off')
})

function setupWithClock(overrides = {}) {
  let clock = 0
  let nextId = 0
  const timers = new Map()
  const spawned = []
  const spawn = (exe, args, options) => {
    const child = new FakeChild(exe, args, options, 6000 + spawned.length)
    child.autoExit = true
    spawned.push(child)
    return child
  }
  const controller = createAwakeController({
    platform: 'darwin',
    pid: 4242,
    spawn,
    log: () => {},
    now: () => clock,
    setTimer: (fn, ms) => {
      const id = ++nextId
      timers.set(id, { fn, at: clock + ms })
      return { id, unref() {} }
    },
    clearTimer: (handle) => {
      timers.delete(handle?.id)
    },
    initialRetryMs: 100,
    maxRetryMs: 400,
    stableHelperMs: 1000,
    ...overrides,
  })
  const advance = (ms) => {
    clock += ms
    for (;;) {
      let next = null
      for (const entry of timers) {
        if (entry[1].at <= clock && (next === null || entry[1].at < next[1].at)) next = entry
      }
      if (next === null) break
      timers.delete(next[0])
      next[1].fn()
    }
  }
  return { controller, spawned, advance }
}

test('unexpected caffeinate exits retry with exponential backoff and reset after a stable run', () => {
  const { controller, spawned, advance } = setupWithClock()
  controller.setConfig({ mode: 'always' })
  assert.equal(spawned.length, 1)

  spawned[0].finish(1)
  assert.equal(spawned.length, 1)
  assert.equal(controller.snapshot().phase, 'error')
  advance(99)
  assert.equal(spawned.length, 1)
  advance(1)
  assert.equal(spawned.length, 2)
  assert.equal(controller.snapshot().phase, 'always')

  spawned[1].finish(1)
  advance(199)
  assert.equal(spawned.length, 2)
  advance(1)
  assert.equal(spawned.length, 3)

  spawned[2].finish(1)
  advance(399)
  assert.equal(spawned.length, 3)
  advance(1)
  assert.equal(spawned.length, 4)

  spawned[3].finish(1)
  advance(399)
  assert.equal(spawned.length, 4)
  advance(1)
  assert.equal(spawned.length, 5)

  // A helper that stayed alive long enough resets the next delay to 100 ms.
  advance(1000)
  spawned[4].finish(1)
  advance(99)
  assert.equal(spawned.length, 5)
  advance(1)
  assert.equal(spawned.length, 6)
  controller.dispose()
})

test('turning mode off cancels a pending retry and spawn failures also back off', () => {
  const { controller, spawned, advance } = setupWithClock()
  controller.setConfig({ mode: 'always' })
  spawned[0].finish(1)
  controller.setConfig({ mode: 'off' })
  advance(500)
  assert.equal(spawned.length, 1)
  assert.equal(controller.snapshot().phase, 'off')

  let attempts = 0
  const failing = setupWithClock({
    spawn: () => {
      attempts += 1
      throw new Error('spawn failed')
    },
  })
  failing.controller.setConfig({ mode: 'always' })
  assert.equal(attempts, 1)
  failing.advance(100)
  assert.equal(attempts, 2)
  failing.advance(200)
  assert.equal(attempts, 3)
  failing.advance(399)
  assert.equal(attempts, 3)
  failing.advance(1)
  assert.equal(attempts, 4)
  failing.controller.dispose()
})

test('unchanged setConfig polls do not clear or accelerate a pending backoff retry', () => {
  const { controller, spawned, advance } = setupWithClock()
  const same = { mode: 'always', allowDisplaySleep: false, graceSeconds: 60 }
  controller.setConfig(same)
  assert.equal(spawned.length, 1)
  spawned[0].finish(1)
  assert.equal(controller.snapshot().phase, 'error')

  // index.js refreshes config on every poll; equivalent values must not
  // reset either the retry timer or the exponential delay.
  for (let i = 0; i < 3; i += 1) {
    controller.setConfig({ ...same })
    advance(30)
  }
  assert.equal(spawned.length, 1)
  advance(10)
  assert.equal(spawned.length, 2)
  assert.equal(controller.snapshot().phase, 'always')

  spawned[1].finish(1)
  controller.setConfig({ ...same })
  advance(150)
  controller.setConfig({ ...same })
  advance(49)
  assert.equal(spawned.length, 2)
  advance(1)
  assert.equal(spawned.length, 3)
  controller.dispose()
})

test('helper errors clear when task activity ends, grace expires, or mode turns off', () => {
  const task = setupWithClock()
  task.controller.setConfig({ mode: 'task', graceSeconds: 30 })
  task.controller.setActivity({ runningAgents: 1 })
  task.spawned[0].finish(1)
  assert.equal(task.controller.snapshot().phase, 'error')
  assert.ok(task.controller.snapshot().helperError)
  task.controller.setActivity({ runningAgents: 0 })
  assert.equal(task.controller.snapshot().phase, 'idle')
  assert.equal(task.controller.snapshot().helperError, null)
  task.advance(1000)
  assert.equal(task.spawned.length, 1)
  task.controller.dispose()

  const grace = setupWithClock()
  grace.controller.setConfig({ mode: 'task', graceSeconds: 0.05 })
  grace.controller.setActivity({ runningAgents: 1 })
  grace.controller.setActivity({ runningAgents: 0 })
  assert.equal(grace.controller.snapshot().phase, 'grace')
  grace.spawned[0].finish(1)
  assert.ok(grace.controller.snapshot().helperError)
  grace.advance(50)
  assert.equal(grace.controller.snapshot().phase, 'idle')
  assert.equal(grace.controller.snapshot().helperError, null)
  grace.advance(1000)
  assert.equal(grace.spawned.length, 1)
  grace.controller.dispose()

  const off = setupWithClock()
  off.controller.setConfig({ mode: 'always' })
  off.spawned[0].finish(1)
  assert.ok(off.controller.snapshot().helperError)
  off.controller.setConfig({ mode: 'off' })
  assert.equal(off.controller.snapshot().phase, 'off')
  assert.equal(off.controller.snapshot().helperError, null)
  off.advance(1000)
  assert.equal(off.spawned.length, 1)
  off.controller.dispose()
})

test('a ChildProcess error event enters backoff and a late exit does not duplicate the retry', () => {
  const { controller, spawned, advance } = setupWithClock()
  controller.setConfig({ mode: 'always' })
  spawned[0].emit('error', new Error('spawn error'))
  assert.equal(spawned.length, 1)
  assert.equal(controller.snapshot().phase, 'error')
  spawned[0].finish(1)
  advance(99)
  assert.equal(spawned.length, 1)
  advance(1)
  assert.equal(spawned.length, 2)
  assert.equal(controller.snapshot().phase, 'always')
  controller.dispose()
})
