import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMenuTasks, buildUnreadTasks, isUnreadState, nextMenuItems, startMenuBarServer } from '../lib/menubar.js'

test('isUnreadState detects unviewed completions and manual unread marks', () => {
  assert.equal(isUnreadState({ completedTurn: 3, readTurn: 2, manualUnread: false }), true)
  assert.equal(isUnreadState({ completedTurn: 2, readTurn: 2, manualUnread: false }), false)
  assert.equal(isUnreadState({ completedTurn: 2, readTurn: 2, manualUnread: true }), true)
  assert.equal(isUnreadState({ completedTurn: 0, readTurn: 0 }), false)
  assert.equal(isUnreadState(null), false)
  assert.equal(isUnreadState({ completedTurn: NaN, readTurn: 0 }), false)
})

test('buildUnreadTasks lists only visible top-level unread sessions', () => {
  const items = [
    { sessionId: 'main-1', updatedAt: 30, parentSessionId: 'parent', projections: { values: { title: 'hidden child' } } },
    { sessionId: 'side-1', updatedAt: 50, origin: 'side', parentSessionId: 'parent', projections: { values: { title: 'side chat' } } },
    { sessionId: 'sub-1', updatedAt: 40, origin: 'subagent', projections: { values: { title: 'subagent' } } },
    { sessionId: 'blank-1', blank: true, updatedAt: 60 },
    { sessionId: 'archived-1', updatedAt: 70, projections: { values: { title: 'archived' } } },
    { sessionId: 'side-orphan', updatedAt: 80, origin: 'side', projections: { values: { title: 'side without parent' } } },
    { sessionId: 'main-2', updatedAt: 20, projections: { values: { title: { title: '研究任务' } } } },
    { sessionId: 'main-3', updatedAt: 10, projections: { values: { title: '另一个任务' } } },
  ]
  function* archivedIds() { yield 'archived-1' }
  const result = buildUnreadTasks(items, new Set(['main-1', 'side-1', 'side-orphan', 'sub-1', 'blank-1', 'archived-1', 'main-2', 'main-3']), archivedIds())
  assert.deepEqual(result.map((item) => item.id), ['main-2', 'main-3'])
  assert.equal(result[0].title, '研究任务')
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
    { sessionId: 'side-orphan', running: true, blank: false, origin: 'side', updatedAt: now },
    { sessionId: 'archived-1', running: false, blank: false, updatedAt: now + 100 },
    { sessionId: 'side-archived-job', running: false, blank: false, origin: 'side', updatedAt: now },
  ]
  const jobs = [
    { id: 'job-1', owner: 'running-job-owner', status: 'running', label: '后台下载' },
    { id: 'job-2', owner: 'running-1', status: 'running', label: '重复所有者' },
    { id: 'job-3', status: 'completed', label: '已完成' },
    { id: 'job-4', owner: 'archived-1', status: 'running', label: '归档会话的任务' },
    { id: 'job-5', owner: 'side-archived-job', status: 'running', label: '隐藏会话的任务' },
  ]
  const result = buildMenuTasks(items, jobs, 5, ['archived-1'])
  assert.deepEqual(result.running, [
    { id: 'running-1', title: '长任务', kind: 'session' },
    { id: 'running-job-owner', title: '后台下载', kind: 'job' },
  ])
  assert.deepEqual(result.recent.map((entry) => entry.id), ['recent-2', 'recent-1'])
  assert.equal(result.recent[0].title, '最近任务 B')
})

test('nextMenuItems keeps the previous list for malformed responses', () => {
  const previous = [{ sessionId: 'keep' }]
  assert.deepEqual(nextMenuItems(previous, { items: [{ sessionId: 'new' }] }), [{ sessionId: 'new' }])
  assert.equal(nextMenuItems(previous, {}), previous)
  assert.equal(nextMenuItems(previous, null), previous)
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
