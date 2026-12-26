import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createAwakeController, caffeinateArgs, normalizeGraceSeconds, normalizeMode } from '../lib/controller.js'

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
  assert.equal(normalizeGraceSeconds(9999), 600)
  assert.equal(normalizeGraceSeconds('x'), 60)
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
