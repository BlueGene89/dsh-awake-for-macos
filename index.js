/**
 * dsh-awake-for-macos — host half.
 *
 * One small wake-lock plugin with three modes:
 *   off    — do nothing; macOS sleeps as usual.
 *   always — keep awake for as long as this DSH host is running.
 *   task   — keep awake while any agent / subagent / background job runs,
 *            release after a short grace period once everything is idle.
 *
 * `allowDisplaySleep` decides how strongly the lock holds:
 *   true  — caffeinate -i -s -w <host pid>  (display may sleep and lock as usual)
 *   false — caffeinate -d -i -s -w <host pid> (display stays on too)
 *
 * The browser half uses three routes registered on the host web server:
 *   GET  /dsh-awake-for-macos/state
 *   PUT  /dsh-awake-for-macos/config   body: { mode?, allowDisplaySleep?, graceSeconds? }
 *   POST /dsh-awake-for-macos/app-action body: { action: "close"|"restart", confirmed? }
 * The app-action route is for the macOS Desktop shell: it refuses to interrupt
 * active agents / queued messages / jobs unless the client resubmits with
 * `confirmed: true`, then launches a detached helper to close or relaunch DSH.
 * Settings are persisted through the configEditor service into this plugin's
 * own Loader row. Writes are serialized in this host half; reads go through the
 * live volatile config references, so changes apply immediately everywhere.
 */
import z from '@deepseek-ai/schemastery'
import { spawn as spawnProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createAwakeController,
  normalizeGraceSeconds,
  normalizeMode,
} from './lib/controller.js'
import { buildAppActionScript, buildDesktopLaunchEnv, detectDesktopControl } from './lib/app-control.js'
import { buildMenuTasks, buildUnreadTasks, isUnreadState, startMenuBarServer } from './lib/menubar.js'

export const name = 'dsh-awake-for-macos'
export const inject = ['webServer', 'approval', 'userQuestions']

const STATE_ROUTE = '/dsh-awake-for-macos/state'
const CONFIG_ROUTE = '/dsh-awake-for-macos/config'
const APP_ACTION_ROUTE = '/dsh-awake-for-macos/app-action'
const MENU_COMMANDS_ROUTE = '/dsh-awake-for-macos/menu/commands'
const POLL_MS = 2000
const MAX_BODY_BYTES = 64 * 1024

const AwakeSchema = z.object({
  mode: z.union(['off', 'always', 'task']).default('off')
    .description('关 / 一直常开 / 有任务时保持唤醒'),
  allowDisplaySleep: z.boolean().default(false)
    .description('熄屏锁屏后继续运行：屏幕可按系统设置熄灭并自动锁屏，系统仍保持唤醒'),
  graceSeconds: z.number().step(1).min(0).max(300).default(60)
    .description('任务全部结束后延迟多少秒释放唤醒锁（仅「有任务时」模式）'),
  showInMenuBar: z.boolean().default(true)
    .description('在 macOS 顶部菜单栏显示 DSH 图标（可查看正在运行的任务、最近任务、新对话和重启等）'),
  attentionAnimation: z.boolean().default(true)
    .description('任务执行时显示 DeepSeek 蓝色轻扫，完成待查看时保持静态蓝色，需要确认时显示金色轻扫；空闲时恢复单色（系统开启减弱动态效果时只显示静态颜色）'),
})

// `.volatile()` returns a copy; collect the marked fields explicitly.
const volatileFields = Object.fromEntries(
  Object.entries(AwakeSchema.dict ?? {}).map(([key, field]) => [key, field.volatile()]),
)
export const Config = z.object({ ...volatileFields })

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function readLive(value, fallback) {
  try {
    if (value !== null && (typeof value === 'object' || typeof value === 'function') && typeof value.get === 'function') {
      const got = value.get()
      return got === undefined ? fallback : got
    }
    return value === undefined ? fallback : value
  } catch {
    return fallback
  }
}

function isLoopbackAddress(address) {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1'
}

/**
 * CSRF guard for config writes.
 *
 * In a regular browser tab the same-origin PUT carries Origin/Host. The DSH
 * Desktop renderer runs on its own app protocol and its same-origin fetch to
 * the loopback host carries the DSH session cookie but no Origin /
 * Sec-Fetch-Site header (observed in 0.3.0-rc.4). So: always require a loopback
 * Host; if an Origin is present it must be the same loopback host (or the DSH
 * desktop app origin); without an Origin, the JSON Content-Type check below
 * plus a custom header-free cross-origin rejection (CORS preflight) still
 * blocks browser CSRF. DSH's own session authentication runs before this.
 */
function isSameOriginMutation(req) {
  const host = req.headers.host
  const origin = req.headers.origin
  if (typeof host !== 'string') return false
  let hostname
  try {
    hostname = new URL(`http://${host}`).hostname
  } catch {
    return false
  }
  const loopbackHost = hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]'
  if (!loopbackHost) return false
  if (typeof origin === 'string') {
    if (origin === 'dsh-app://app' || origin === 'dsh-app://app/') return true
    try {
      const parsed = new URL(origin)
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.host === host
    } catch {
      return false
    }
  }
  return true
}

function sendJson(res, statusCode, value) {
  const body = JSON.stringify(value)
  res.statusCode = statusCode
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('content-length', String(Buffer.byteLength(body)))
  res.end(body)
}

async function readJsonBody(req) {
  req.setEncoding('utf8')
  let text = ''
  for await (const chunk of req) {
    text += chunk
    if (Buffer.byteLength(text) > MAX_BODY_BYTES) throw new Error('request body exceeds 64 KiB')
  }
  if (text.length === 0) throw new Error('request body is required')
  const value = JSON.parse(text)
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('request body must be an object')
  }
  return value
}

function sanitizePatch(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('config update must be an object')
  }
  const allowed = new Set(['mode', 'allowDisplaySleep', 'graceSeconds', 'showInMenuBar', 'attentionAnimation'])
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`unknown setting: ${key}`)
  }
  const patch = {}
  if ('mode' in value) {
    if (!['off', 'always', 'task'].includes(value.mode)) {
      throw new Error('mode must be one of: off, always, task')
    }
    patch.mode = value.mode
  }
  if ('allowDisplaySleep' in value) {
    if (typeof value.allowDisplaySleep !== 'boolean') {
      throw new Error('allowDisplaySleep must be a boolean')
    }
    patch.allowDisplaySleep = value.allowDisplaySleep
  }
  if ('graceSeconds' in value) {
    if (typeof value.graceSeconds !== 'number' || !Number.isFinite(value.graceSeconds)) {
      throw new Error('graceSeconds must be a finite number')
    }
    patch.graceSeconds = Math.round(normalizeGraceSeconds(value.graceSeconds))
  }
  if ('showInMenuBar' in value) {
    if (typeof value.showInMenuBar !== 'boolean') {
      throw new Error('showInMenuBar must be a boolean')
    }
    patch.showInMenuBar = value.showInMenuBar
  }
  if ('attentionAnimation' in value) {
    if (typeof value.attentionAnimation !== 'boolean') {
      throw new Error('attentionAnimation must be a boolean')
    }
    patch.attentionAnimation = value.attentionAnimation
  }
  if (Object.keys(patch).length === 0) throw new Error('no supported setting in the update')
  return patch
}

function getService(ctx, serviceName) {
  try {
    return ctx.get(serviceName)
  } catch {
    return undefined
  }
}

export function apply(ctx, config = {}) {
  const warn = (message) => {
    try {
      ctx.logger?.warn?.(`[dsh-awake-for-macos] ${message}`)
    } catch {
      /* logger optional */
    }
  }
  const info = (message) => {
    try {
      ctx.logger?.info?.(`[dsh-awake-for-macos] ${message}`)
    } catch {
      /* logger optional */
    }
  }

  const controller = createAwakeController({
    platform: process.platform,
    pid: process.pid,
    log: (level, message) => (level === 'warn' ? warn(message) : info(message)),
  })

  let stopped = false
  const rawConfig = config && typeof config === 'object' ? config : {}
  const desktopTarget = detectDesktopControl()
  const pluginRoot = path.dirname(fileURLToPath(import.meta.url))
  const menuBinary = path.join(pluginRoot, 'native', 'dsh-awake-menubar')
  const menuIcon = path.join(pluginRoot, 'native', 'dsh-template.png')
  const menuGoldIcon = path.join(pluginRoot, 'native', 'dsh-gold.png')
  const menuBlueIcon = path.join(pluginRoot, 'native', 'dsh-blue.png')
  const menuWhiteIcon = path.join(pluginRoot, 'native', 'dsh-white.png')
  const menuDarkIcon = path.join(pluginRoot, 'native', 'dsh-dark.png')
  const menuBarAvailable = process.platform === 'darwin' && desktopTarget !== null && existsSync(menuBinary)
  let latestActivity = { runningAgents: 0, liveJobs: 0, queuedMessages: 0 }
  let latestRunningJobs = []
  let lastMenuItems = []
  let pendingMenuCommands = []
  let menuServer = null
  let menuHelper = null
  let menuStarting = false
  let menuRetryAt = 0
  let pendingAttention = 0
  let latestAttentionCount = 0
  const unreadSessions = new Set()

  function refreshConfig() {
    controller.setConfig({
      mode: normalizeMode(readLive(rawConfig.mode, 'off')),
      allowDisplaySleep: readLive(rawConfig.allowDisplaySleep, false) === true,
      graceSeconds: normalizeGraceSeconds(readLive(rawConfig.graceSeconds, 60)),
    })
  }

  /**
   * Recount active work from authoritative registries. Event listeners below
   * are only wake-up triggers; they never add or remove from a running total.
   */
  function countActivity() {
    let runningAgents = 0
    let queuedMessages = 0
    const liveAgents = []
    const runningJobs = []
    const agents = getService(ctx, 'agents')
    if (agents !== undefined && typeof agents.list === 'function') {
      try {
        for (const agent of agents.list() ?? []) {
          if (agent === null || agent === undefined) continue
          liveAgents.push(agent)
          if (agent.status === 'running') {
            runningAgents++
            // Queued messages only mean live work while their agent is actually
            // running. An idle agent can keep stale inbox entries; counting those
            // would make the menu bar sweep forever with nothing executing.
            try {
              const inbox = agent.inbox
              const nextTurn = Array.isArray(inbox?.nextTurn) ? inbox.nextTurn.length : 0
              const nextStep = Array.isArray(inbox?.nextStep) ? inbox.nextStep.length : 0
              queuedMessages += nextTurn + nextStep
            } catch {
              /* inbox is optional on minimal agent fakes */
            }
          }
        }
      } catch (error) {
        warn(`agent scan failed: ${errorMessage(error)}`)
      }
    }

    let liveJobs = 0
    const jobs = getService(ctx, 'jobs')
    if (jobs !== undefined && typeof jobs.list === 'function') {
      const seen = new Map()
      const addList = (list) => {
        if (!Array.isArray(list)) return
        for (const job of list) {
          if (job !== null && job !== undefined && job.id !== undefined) seen.set(job.id, job)
        }
      }
      try {
        addList(jobs.list()) // unowned jobs only
      } catch {
        /* ignore registry teardown races */
      }
      for (const agent of liveAgents) {
        const caller = typeof agent.sessionId === 'string'
          ? agent.sessionId
          : (typeof agent.id === 'string' ? agent.id : undefined)
        if (caller === undefined) continue
        try {
          addList(jobs.list(caller))
        } catch {
          /* owner may have gone away between list() and this call */
        }
      }
      for (const job of seen.values()) {
        if (job.status === 'running' || job.status === 'stopping') {
          liveJobs++
          runningJobs.push(job)
        }
      }
    }
    latestRunningJobs = runningJobs
    return { runningAgents, liveJobs, queuedMessages }
  }

  function resync() {
    if (stopped) return
    refreshConfig()
    try {
      latestActivity = countActivity()
      controller.setActivity(latestActivity)
    } catch (error) {
      warn(`activity resync failed: ${errorMessage(error)}`)
    }
    try {
      syncMenu()
    } catch (error) {
      warn(`menu bar sync failed: ${errorMessage(error)}`)
    }
  }

  function canPersist() {
    return Boolean(ctx.fiber?.entry) && typeof getService(ctx, 'configEditor')?.edit === 'function'
  }

  function statePayload() {
    const editable = canPersist()
    return {
      ...controller.snapshot(),
      queuedMessages: latestActivity.queuedMessages,
      desktopActions: desktopTarget !== null,
      menuBarAvailable,
      showInMenuBar: readLive(rawConfig.showInMenuBar, true) !== false,
      attentionAnimation: readLive(rawConfig.attentionAnimation, true) !== false,
      attentionCount: latestAttentionCount,
      persistent: editable,
      configWritable: editable,
    }
  }

  let saveTail = Promise.resolve()
  let appActionPending = null

  function queueSave(patch) {
    const run = saveTail.then(async () => {
      const entry = ctx.fiber?.entry
      const editor = getService(ctx, 'configEditor')
      if (entry === undefined || entry === null || typeof editor?.edit !== 'function') {
        throw new Error('当前环境无法保存设置（缺少 configEditor）')
      }
      await editor.edit(entry, (current) => ({ ...current, ...patch }))
      resync()
      return statePayload()
    })
    saveTail = run.then(() => undefined, () => undefined)
    return run
  }

  // --------------------------------------------------------------- menu bar
  function queueMenuCommand(command) {
    if (stopped) return
    pendingMenuCommands.push(command)
    if (pendingMenuCommands.length > 20) pendingMenuCommands = pendingMenuCommands.slice(-20)
  }

  function actionError(message, statusCode, body) {
    const error = new Error(message)
    error.statusCode = statusCode
    if (body !== undefined) error.body = body
    return error
  }

  async function performDesktopAction(action, confirmed) {
    if (desktopTarget === null) {
      throw actionError('desktop-unavailable', 501, { error: 'desktop-unavailable' })
    }
    if (action !== 'close' && action !== 'restart') {
      throw actionError('action must be close or restart', 400)
    }
    if (appActionPending !== null) {
      throw actionError('action-pending', 409, { error: 'action-pending' })
    }
    refreshConfig()
    const activity = countActivity()
    latestActivity = activity
    controller.setActivity(activity)
    const activeCount = activity.runningAgents + activity.queuedMessages + activity.liveJobs
    if (confirmed !== true && activeCount > 0) {
      throw actionError('active-tasks', 409, { error: 'active-tasks', active: activity })
    }
    appActionPending = action
    const releasePending = () => {
      if (appActionPending === action) appActionPending = null
    }
    let helper
    try {
      const script = buildAppActionScript(action, desktopTarget)
      helper = spawnProcess('/bin/sh', ['-c', script], {
        detached: true,
        stdio: 'ignore',
        env: buildDesktopLaunchEnv(process.env),
      })
      helper.on('error', (error) => {
        warn(`app action helper failed: ${errorMessage(error)}`)
        releasePending()
      })
      helper.on('exit', releasePending)
      helper.unref()
    } catch (error) {
      appActionPending = null
      throw error
    }
    info(`scheduled desktop action: ${action}`)
    return { ok: true, action }
  }

  async function buildMenuState() {
    refreshConfig()
    let items = []
    const sessions = getService(ctx, 'sessionController')
    if (sessions !== undefined && typeof sessions.list === 'function') {
      try {
        const value = await sessions.list({}, AbortSignal.timeout(3000))
        const nextItems = Array.isArray(value?.items) ? value.items : []
        lastMenuItems = nextItems
        items = nextItems
      } catch (error) {
        items = lastMenuItems
        warn(`menu bar session list failed: ${errorMessage(error)}`)
      }
    }
    const activity = countActivity()
    latestActivity = activity
    controller.setActivity(activity)
    let archivedSessionIds = []
    const workspaces = getService(ctx, 'workspaceRegistry')
    try {
      const archived = workspaces?.archivedSessionIds
      archivedSessionIds = Array.isArray(archived) ? archived : archived instanceof Set ? [...archived] : []
    } catch {
      /* archived set is optional for menu reminders */
    }
    const tasks = buildMenuTasks(items, latestRunningJobs, 5, archivedSessionIds)
    const unreadTasks = buildUnreadTasks(items, unreadSessions, archivedSessionIds, 8)
    return {
      mode: normalizeMode(readLive(rawConfig.mode, 'off')),
      allowDisplaySleep: readLive(rawConfig.allowDisplaySleep, false) === true,
      attentionAnimation: readLive(rawConfig.attentionAnimation, true) !== false,
      running: tasks.running,
      recent: tasks.recent,
      unread: unreadTasks,
      activeCount: activity.runningAgents + activity.queuedMessages + activity.liveJobs,
      attentionCount: latestAttentionCount,
      unreadCount: unreadTasks.length,
    }
  }

  async function handleMenuAction(body) {
    const action = body?.action
    if (action === 'refresh') {
      queueMenuCommand({ type: 'reload' })
      return { ok: true }
    }
    if (action === 'open-session') {
      if (typeof body.sessionId !== 'string' || body.sessionId === '') throw new Error('sessionId is required')
      queueMenuCommand({ type: 'open-session', sessionId: body.sessionId })
      return { ok: true }
    }
    if (action === 'new-session') {
      const sessions = getService(ctx, 'sessionController')
      if (sessions === undefined || typeof sessions.create !== 'function') {
        throw actionError('session service unavailable', 503)
      }
      const created = await sessions.create({})
      if (typeof created?.sessionId !== 'string') throw new Error('session creation failed')
      queueMenuCommand({ type: 'open-session', sessionId: created.sessionId })
      return { ok: true, sessionId: created.sessionId }
    }
    if (action === 'set-mode') {
      if (!['off', 'always', 'task'].includes(body.mode)) throw new Error('invalid mode')
      await queueSave({ mode: body.mode })
      return { ok: true, mode: body.mode }
    }
    if (action === 'restart') return await performDesktopAction('restart', body.confirmed === true)
    if (action === 'quit') return await performDesktopAction('close', body.confirmed === true)
    throw new Error('unknown menu action')
  }

  async function startMenu() {
    if (stopped || !menuBarAvailable || menuServer !== null) return
    const token = randomBytes(24).toString('hex')
    const server = await startMenuBarServer({
      token,
      getState: buildMenuState,
      onAction: handleMenuAction,
    })
    if (stopped || readLive(rawConfig.showInMenuBar, true) === false) {
      await server.close()
      return
    }
    menuServer = server
    const child = spawnProcess(menuBinary, [
      '--port', String(server.port),
      '--icon', menuIcon,
      '--gold', menuGoldIcon,
      '--blue', menuBlueIcon,
      '--white', menuWhiteIcon,
      '--dark', menuDarkIcon,
      '--app', desktopTarget?.appPath ?? '',
    ], { stdio: ['pipe', 'ignore', 'ignore'] })
    menuHelper = child
    // Pass the bearer token over stdin instead of argv, so it never appears in
    // process listings. The helper reads one line at startup.
    child.stdin?.on('error', () => {})
    child.stdin?.end(`${token}\n`)
    const releaseHelper = () => {
      if (menuHelper !== child) return
      menuHelper = null
      menuRetryAt = Date.now() + 3000
      const serverToClose = menuServer
      menuServer = null
      if (serverToClose !== null) void serverToClose.close()
    }
    child.on('error', (error) => {
      warn(`menu bar helper failed: ${errorMessage(error)}`)
      releaseHelper()
    })
    child.on('exit', releaseHelper)
  }

  function stopMenu() {
    const child = menuHelper
    menuHelper = null
    if (child !== null) {
      try {
        child.kill('SIGTERM')
      } catch {
        /* helper already gone */
      }
    }
    const server = menuServer
    menuServer = null
    return server === null ? Promise.resolve() : server.close()
  }

  function syncMenu() {
    if (stopped) return
    const enabled = menuBarAvailable && readLive(rawConfig.showInMenuBar, true) !== false
    if (enabled) {
      if (!menuStarting && menuServer === null && menuHelper === null && Date.now() >= menuRetryAt) {
        menuStarting = true
        startMenu()
          .catch((error) => {
            menuRetryAt = Date.now() + 5000
            warn(`menu bar start failed: ${errorMessage(error)}`)
          })
          .finally(() => {
            menuStarting = false
          })
      }
    } else if (menuServer !== null || menuHelper !== null) {
      void stopMenu()
    }
  }

  // Keep the framework's generated form for this row out of the Plugins page;
  // the plugin draws both its settings section and its header control itself.
  const settings = getService(ctx, 'settings')
  if (settings !== undefined && typeof settings.configure === 'function') {
    try {
      ctx.effect(() => settings.configure({ auto: false }, ctx.fiber), 'dsh-awake-for-macos: settings page policy')
    } catch (error) {
      warn(`settings.configure failed: ${errorMessage(error)}`)
    }
  }

  // -------------------------------------------------------------------- routes
  const webServer = getService(ctx, 'webServer')
  if (webServer !== undefined && typeof webServer.register === 'function') {
    ctx.effect(() => {
      try {
        return webServer.register({
          kind: 'exact',
          path: STATE_ROUTE,
          async handler(req, res) {
            if (!isLoopbackAddress(req.socket?.remoteAddress)) {
              sendJson(res, 403, { error: 'state is available only over a loopback connection' })
              return
            }
            if (req.method !== 'GET') {
              res.setHeader('allow', 'GET')
              sendJson(res, 405, { error: 'method not allowed' })
              return
            }
            try {
              resync()
              sendJson(res, 200, statePayload())
            } catch (error) {
              sendJson(res, 500, { error: errorMessage(error) })
            }
          },
        })
      } catch (error) {
        warn(`state route registration failed: ${errorMessage(error)}`)
        return () => {}
      }
    }, 'dsh-awake-for-macos: state route')

    ctx.effect(() => {
      try {
        return webServer.register({
          kind: 'exact',
          path: CONFIG_ROUTE,
          async handler(req, res) {
            if (req.method !== 'PUT') {
              res.setHeader('allow', 'PUT')
              sendJson(res, 405, { error: 'method not allowed' })
              return
            }
            if (!isLoopbackAddress(req.socket?.remoteAddress)) {
              sendJson(res, 403, { error: 'config is available only over a loopback connection' })
              return
            }
            if (!isSameOriginMutation(req)) {
              sendJson(res, 403, { error: 'config updates require a same-origin browser request' })
              return
            }
            const contentType = req.headers['content-type']
            if (typeof contentType !== 'string' || !contentType.toLowerCase().startsWith('application/json')) {
              sendJson(res, 415, { error: 'config updates require application/json' })
              return
            }
            try {
              const body = await readJsonBody(req)
              const patch = sanitizePatch(body)
              const next = await queueSave(patch)
              resync()
              sendJson(res, 200, next)
            } catch (error) {
              sendJson(res, 400, { error: errorMessage(error) })
            }
          },
        })
      } catch (error) {
        warn(`config route registration failed: ${errorMessage(error)}`)
        return () => {}
      }
    }, 'dsh-awake-for-macos: config route')

    ctx.effect(() => {
      try {
        return webServer.register({
          kind: 'exact',
          path: APP_ACTION_ROUTE,
          async handler(req, res) {
            if (req.method !== 'POST') {
              res.setHeader('allow', 'POST')
              sendJson(res, 405, { error: 'method not allowed' })
              return
            }
            if (!isLoopbackAddress(req.socket?.remoteAddress)) {
              sendJson(res, 403, { error: 'app actions are available only over a loopback connection' })
              return
            }
            if (!isSameOriginMutation(req)) {
              sendJson(res, 403, { error: 'app actions require a same-origin browser request' })
              return
            }
            const contentType = req.headers['content-type']
            if (typeof contentType !== 'string' || !contentType.toLowerCase().startsWith('application/json')) {
              sendJson(res, 415, { error: 'app actions require application/json' })
              return
            }
            try {
              const body = await readJsonBody(req)
              if (body.action !== 'close' && body.action !== 'restart') {
                throw new Error('action must be close or restart')
              }
              if (body.confirmed !== undefined && typeof body.confirmed !== 'boolean') {
                throw new Error('confirmed must be a boolean')
              }
              const result = await performDesktopAction(body.action, body.confirmed)
              sendJson(res, 200, result)
            } catch (error) {
              sendJson(res, error?.statusCode ?? 400, error?.body ?? { error: errorMessage(error) })
            }
          },
        })
      } catch (error) {
        warn(`app action route registration failed: ${errorMessage(error)}`)
        return () => {}
      }
    }, 'dsh-awake-for-macos: app action route')

    ctx.effect(() => {
      try {
        return webServer.register({
          kind: 'exact',
          path: MENU_COMMANDS_ROUTE,
          async handler(req, res) {
            if (!isLoopbackAddress(req.socket?.remoteAddress)) {
              sendJson(res, 403, { error: 'menu commands are available only over a loopback connection' })
              return
            }
            if (req.method !== 'GET') {
              res.setHeader('allow', 'GET')
              sendJson(res, 405, { error: 'method not allowed' })
              return
            }
            const commands = pendingMenuCommands
            pendingMenuCommands = []
            sendJson(res, 200, { commands })
          },
        })
      } catch (error) {
        warn(`menu commands route registration failed: ${errorMessage(error)}`)
        return () => {}
      }
    }, 'dsh-awake-for-macos: menu commands route')
  } else {
    warn('webServer service missing; state/config/app-action routes not registered')
  }

  // ---------------------------------------------------------- attention state
  // A pending approval or user question means DSH is waiting for the user.
  // Observe the waterfall without claiming the request: call next() untouched
  // and keep the count only while the answerer's promise is unsettled.
  function trackAttention(promise, signal) {
    pendingAttention += 1
    latestAttentionCount = pendingAttention
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      pendingAttention = Math.max(0, pendingAttention - 1)
      latestAttentionCount = pendingAttention
      if (signal && typeof signal.removeEventListener === 'function') {
        signal.removeEventListener('abort', done)
      }
    }
    if (signal && typeof signal.addEventListener === 'function') {
      if (signal.aborted) done()
      else signal.addEventListener('abort', done, { once: true })
    }
    Promise.resolve(promise).then(done, done)
    return promise
  }

  function recordSessionReadState(readState) {
    if (!readState || typeof readState.sessionId !== 'string') return
    const id = readState.sessionId
    if (isUnreadState(readState)) unreadSessions.add(id)
    else unreadSessions.delete(id)
  }

  ctx.effect(() => {
    let closed = false
    const abort = new AbortController()
    const status = getService(ctx, 'sessionStatus')
    if (status !== undefined && typeof status.follow === 'function') {
      void (async () => {
        let delay = 1000
        const wait = (ms) => new Promise((resolve) => {
          const done = () => {
            clearTimeout(timer)
            abort.signal.removeEventListener('abort', done)
            resolve()
          }
          const timer = setTimeout(done, ms)
          abort.signal.addEventListener('abort', done, { once: true })
        })
        while (!closed && !abort.signal.aborted) {
          try {
            for await (const frame of status.follow(abort.signal)) {
              if (closed) break
              if (frame?.type === 'baseline' && Array.isArray(frame.items)) {
                delay = 1000
                unreadSessions.clear()
                for (const item of frame.items) recordSessionReadState(item)
              } else if (frame?.type === 'changed') {
                recordSessionReadState(frame.state)
              }
            }
            if (!closed && !abort.signal.aborted) {
              warn('session read-state stream ended; reconnecting')
            }
          } catch (error) {
            if (!closed && !abort.signal.aborted) {
              warn(`session read-state stream failed: ${errorMessage(error)}`)
            }
          }
          if (closed || abort.signal.aborted) break
          await wait(delay)
          delay = Math.min(delay * 2, 30000)
        }
      })()
    }
    return () => {
      closed = true
      abort.abort()
      unreadSessions.clear()
    }
  }, 'dsh-awake-for-macos: unread completion tracking')

  ctx.effect(() => {
    const disposers = []
    const observe = (eventName) => {
      try {
        const off = ctx.on(eventName, function (_request, next) {
          let result
          try {
            result = next()
          } catch (error) {
            return Promise.reject(error)
          }
          return trackAttention(result, _request?.signal)
        }, { prepend: true })
        if (typeof off === 'function') disposers.push(off)
      } catch (error) {
        warn(`attention listener failed (${eventName}): ${errorMessage(error)}`)
      }
    }
    observe('approval/request')
    observe('user-questions/request')
    return () => {
      for (const off of disposers) {
        try {
          off()
        } catch {
          /* ignore cleanup errors */
        }
      }
      pendingAttention = 0
      latestAttentionCount = 0
    }
  }, 'dsh-awake-for-macos: attention tracking')

  // ------------------------------------------------------------- subscriptions
  ctx.effect(() => {
    const disposers = []
    let offJobs = null

    const onTick = () => {
      try {
        resync()
      } catch (error) {
        warn(`poll/resync failed: ${errorMessage(error)}`)
      }
    }

    const attachJobs = () => {
      if (offJobs !== null) return
      const jobs = getService(ctx, 'jobs')
      if (jobs?.events === undefined || typeof jobs.events.subscribe !== 'function') return
      try {
        const off = jobs.events.subscribe({ owners: 'all' }, (event) => {
          const type = event?.type
          if (type === 'output' || type === 'progress') return
          onTick()
        })
        if (typeof off === 'function') offJobs = off
      } catch (error) {
        warn(`jobs subscription failed: ${errorMessage(error)}`)
      }
    }

    const poll = setInterval(() => {
      attachJobs()
      onTick()
    }, POLL_MS)
    if (typeof poll.unref === 'function') poll.unref()
    disposers.push(() => clearInterval(poll))

    for (const eventName of ['agent/status', 'subagent/start', 'subagent/end', 'loader/volatile-update']) {
      try {
        const off = ctx.on(eventName, onTick)
        if (typeof off === 'function') disposers.push(off)
      } catch (error) {
        warn(`event subscription failed (${eventName}): ${errorMessage(error)}`)
      }
    }
    attachJobs()

    resync()

    return () => {
      stopped = true
      for (const dispose of disposers) {
        try {
          dispose()
        } catch {
          /* ignore cleanup errors */
        }
      }
      if (typeof offJobs === 'function') {
        try {
          offJobs()
        } catch {
          /* ignore cleanup errors */
        }
      }
      offJobs = null
      void stopMenu()
      controller.dispose()
    }
  })
}
