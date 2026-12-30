import test from 'node:test'
import assert from 'node:assert/strict'
import { followReadStates, waitForAbortable } from '../lib/read-state.js'

test('followReadStates backs off when a stream ends right after baseline', async () => {
  const controller = new AbortController()
  const waits = []
  let attempts = 0
  const follow = async function* () {
    attempts += 1
    yield { type: 'baseline', items: [] }
  }
  const wait = async (ms) => {
    waits.push(ms)
    if (waits.length >= 3) controller.abort()
  }
  await followReadStates({
    follow,
    signal: controller.signal,
    onFrame: () => {},
    warn: () => {},
    wait,
    now: () => 1000,
  })
  assert.equal(attempts, 3)
  assert.deepEqual(waits, [1000, 2000, 4000])
})

test('a changed frame resets reconnect backoff', async () => {
  const controller = new AbortController()
  const waits = []
  let attempts = 0
  const follow = async function* () {
    attempts += 1
    yield { type: 'baseline', items: [] }
    if (attempts === 2) yield { type: 'changed', state: { sessionId: 's1', completedTurn: 1, readTurn: 0, manualUnread: false } }
  }
  const wait = async (ms) => {
    waits.push(ms)
    if (waits.length >= 3) controller.abort()
  }
  await followReadStates({
    follow,
    signal: controller.signal,
    onFrame: () => {},
    warn: () => {},
    wait,
    now: () => 1000,
  })
  assert.deepEqual(waits, [1000, 1000, 2000])
})

test('waitForAbortable resolves immediately when aborted', async () => {
  const controller = new AbortController()
  const pending = waitForAbortable(60_000, controller.signal)
  controller.abort()
  await pending
})
