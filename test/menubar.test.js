import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMenuTasks, isUnreadState, startMenuBarServer } from '../lib/menubar.js'

test('isUnreadState detects unviewed completions and manual unread marks', () => {
  assert.equal(isUnreadState({ completedTurn: 3, readTurn: 2, manualUnread: false }), true)
  assert.equal(isUnreadState({ completedTurn: 2, readTurn: 2, manualUnread: false }), false)
  assert.equal(isUnreadState({ completedTurn: 2, readTurn: 2, manualUnread: true }), true)
  assert.equal(isUnreadState({ completedTurn: 0, readTurn: 0 }), false)
  assert.equal(isUnreadState(null), false)
  assert.equal(isUnreadState({ completedTurn: NaN, readTurn: 0 }), false)
})

test('buildMenuTasks lists running sessions, running jobs, and recent sessions', () => {
  const now = 1_700_000_000_000
  const items = [
    { sessionId: 'running-1', running: true, blank: false, updatedAt: now, projections: { values: { title: '长任务' } } },
    { sessionId: 'running-job-owner', running: false, blank: false, updatedAt: now - 100, projections: { values: { title: 'Owner' } } },
    { sessionId: 'recent-1', running: false, blank: false, updatedAt: now - 200, projections: { values: { title: '最近任务 A' } } },
    { sessionId: 'recent-2', running: false, blank: false, updatedAt: now - 50, projections: { values: { title: { title: '最近任务 B' } } } },
    { sessionId: 'blank', running: true, blank: true, updatedAt: now },
    { sessionId: 'child', running: true, blank: false, origin: 'subagent', updatedAt: now },
    { sessionId: 'child-2', running: false, blank: false, parentSessionId: 'recent-1', updatedAt: now },
  ]
  const jobs = [
    { id: 'job-1', owner: 'running-job-owner', status: 'running', label: '后台下载' },
    { id: 'job-2', owner: 'running-1', status: 'running', label: '重复所有者' },
    { id: 'job-3', status: 'completed', label: '已完成' },
  ]
  const result = buildMenuTasks(items, jobs, 5)
  assert.deepEqual(result.running, [
    { id: 'running-1', title: '长任务', kind: 'session' },
    { id: 'running-job-owner', title: '后台下载', kind: 'job' },
  ])
  assert.deepEqual(result.recent.map((entry) => entry.id), ['recent-2', 'recent-1'])
  assert.equal(result.recent[0].title, '最近任务 B')
})

test('buildMenuTasks tolerates empty and malformed input', () => {
  assert.deepEqual(buildMenuTasks(undefined, null), { running: [], recent: [] })
  assert.deepEqual(buildMenuTasks([null, {}, { sessionId: 'x', blank: false, updatedAt: 1 }], [], 5).recent.map((entry) => entry.id), ['x'])
})

test('menu bar server requires the bearer token and serves state/actions', async () => {
  const token = 'test-token'
  const server = await startMenuBarServer({
    token,
    getState: async () => ({ mode: 'off', allowDisplaySleep: false, running: [], recent: [], activeCount: 0 }),
    onAction: async (body) => {
      if (body.action === 'unknown') {
        const error = new Error('unknown action')
        error.statusCode = 400
        throw error
      }
      return { ok: true, echo: body.action }
    },
  })
  try {
    const unauthorized = await fetch(`http://127.0.0.1:${server.port}/state`)
    assert.equal(unauthorized.status, 401)
    const headers = { authorization: `Bearer ${token}` }
    const state = await (await fetch(`http://127.0.0.1:${server.port}/state`, { headers })).json()
    assert.equal(state.mode, 'off')
    const action = await (await fetch(`http://127.0.0.1:${server.port}/action`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'refresh' }),
    })).json()
    assert.deepEqual(action, { ok: true, echo: 'refresh' })
    const missing = await fetch(`http://127.0.0.1:${server.port}/action`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'unknown' }),
    })
    assert.equal(missing.status, 400)
  } finally {
    await server.close()
  }
})
