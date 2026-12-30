/**
 * Loopback bridge between the Host plugin and the native macOS menu-bar helper.
 * The helper is a tiny AppKit executable; all DSH state and actions stay in the
 * Host, reached through a random bearer token bound to 127.0.0.1.
 */
import http from 'node:http'
import { timingSafeEqual } from 'node:crypto'

const MAX_BODY_BYTES = 32 * 1024

/** Whether a Host Session reading record represents an unviewed completion. */
export function isUnreadState(state) {
  if (!state || typeof state !== 'object') return false
  if (state.manualUnread === true) return true
  return Number.isFinite(state.completedTurn) && Number.isFinite(state.readTurn)
    && state.completedTurn > state.readTurn
}

function toIdSet(ids) {
  if (ids == null || typeof ids === 'string' || typeof ids[Symbol.iterator] !== 'function') return new Set()
  return new Set(ids)
}

/** Keep the last valid Session list when the controller returns a malformed value. */
export function nextMenuItems(previous, value) {
  return Array.isArray(value?.items) ? value.items : previous
}

/**
 * Completed sessions that still need the user's attention. Only top-level,
 * non-archived Sessions with a visible sidebar row produce a reminder: subagent
 * and side-conversation records never show the sidebar unread dot.
 */
export function buildUnreadTasks(items, unreadIds, archivedIds = [], limit = 8) {
  const ids = toIdSet(unreadIds)
  const archived = toIdSet(archivedIds)
  return (Array.isArray(items) ? items : [])
    .filter((item) => item
      && typeof item.sessionId === 'string'
      && item.blank !== true
      && item.origin !== 'subagent'
      && item.origin !== 'side'
      && item.parentSessionId === undefined
      && !archived.has(item.sessionId)
      && ids.has(item.sessionId))
    .sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0))
    .slice(0, limit)
    .map((item) => ({
      id: item.sessionId,
      title: titleOf(item),
      kind: 'session',
      updatedAt: item.updatedAt ?? 0,
    }))
}

function titleOf(item) {
  let value = item?.projections?.values?.title
  if (value !== null && typeof value === 'object') value = value.title
  if (typeof value !== 'string') return ''
  return value.trim()
}

/**
 * Build the task lists the menu-bar helper displays from DSH Session summaries
 * and background Job views. Pure function: unit-testable without a Host.
 */
export function buildMenuTasks(items, jobs = [], limit = 5, archivedIds = []) {
  const sessions = Array.isArray(items) ? items : []
  const archived = toIdSet(archivedIds)
  const visible = sessions.filter((item) => item
    && typeof item.sessionId === 'string'
    && item.blank !== true
    && item.origin !== 'subagent'
    && item.origin !== 'side'
    && item.parentSessionId === undefined
    && !archived.has(item.sessionId))
  const visibleIds = new Set(visible.map((item) => item.sessionId))
  const runningSessions = visible.filter((item) => item.running === true)
  const running = runningSessions.map((item) => ({
    id: item.sessionId,
    title: titleOf(item),
    kind: 'session',
  }))
  const seen = new Set(running.map((item) => item.id))
  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (job?.status !== 'running' && job?.status !== 'stopping') continue
    const owner = typeof job.owner === 'string' ? job.owner : ''
    if (owner !== '' && (!visibleIds.has(owner) || seen.has(owner))) continue
    running.push({
      id: owner,
      title: typeof job.label === 'string' ? job.label.trim() : '',
      kind: 'job',
    })
    if (owner !== '') seen.add(owner)
  }
  const recent = visible
    .filter((item) => item.running !== true && !seen.has(item.sessionId))
    .sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0))
    .slice(0, limit)
    .map((item) => ({
      id: item.sessionId,
      title: titleOf(item),
      kind: 'session',
      updatedAt: item.updatedAt ?? 0,
    }))
  return { running: running.slice(0, limit), recent }
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

async function readJson(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('request body exceeds 32 KiB')
    chunks.push(chunk)
  }
  if (size === 0) throw new Error('request body is required')
  const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('request body must be an object')
  }
  return value
}

function authorized(req, token) {
  const header = req.headers.authorization
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) return false
  const supplied = Buffer.from(header.slice(7))
  const expected = Buffer.from(token)
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}

/**
 * Start the private HTTP bridge. Returns { port, close }.
 * `getState()` returns the menu snapshot; `onAction(payload)` performs actions.
 */
export async function startMenuBarServer({ token, getState, onAction }) {
  const server = http.createServer(async (req, res) => {
    try {
      if (!authorized(req, token)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      if (req.method === 'GET' && req.url === '/state') {
        sendJson(res, 200, await getState())
        return
      }
      if (req.method === 'POST' && req.url === '/action') {
        const body = await readJson(req)
        const result = await onAction(body)
        sendJson(res, 200, result ?? { ok: true })
        return
      }
      sendJson(res, 404, { error: 'not found' })
    } catch (error) {
      const status = Number.isInteger(error?.statusCode) ? error.statusCode : 400
      sendJson(res, status, { error: error instanceof Error ? error.message : String(error) })
    }
  })
  await new Promise((resolve, reject) => {
    const onError = (error) => reject(error)
    server.once('error', onError)
    server.listen(0, '127.0.0.1', () => {
      server.off('error', onError)
      resolve()
    })
  })
  const address = server.address()
  return {
    port: typeof address === 'object' && address !== null ? address.port : 0,
    close: () => new Promise((resolve) => {
      try {
        server.close(() => resolve())
        server.closeAllConnections?.()
      } catch {
        resolve()
      }
    }),
  }
}
