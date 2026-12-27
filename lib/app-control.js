/**
 * Desktop app lifecycle helpers.
 *
 * The DSH Desktop Host is a child of the Electron main process and receives
 * IPC from it. This module only describes how to reach that macOS Desktop
 * target; it never decides whether active work may be interrupted (the caller
 * gates that on an explicit confirmation).
 */
import { existsSync as nodeExistsSync } from 'node:fs'
import path from 'node:path'

/** Single-quote a value for a POSIX shell, including embedded single quotes. */
export function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}

/**
 * `open` passes the caller's environment to the launched app. The Host runs
 * with Electron's Node-mode switch (ELECTRON_RUN_AS_NODE=1) and DSH_* session
 * variables; forwarding those makes the relaunched GUI app run as a plain Node
 * process and exit in ~0.1s (Dock icon bounces, no window). Strip launch-mode
 * and old-session variables before spawning the helper that calls `open`.
 */
export function buildDesktopLaunchEnv(source = process.env) {
  const env = {}
  for (const [key, value] of Object.entries(source ?? {})) {
    if (value === undefined) continue
    if (key === 'ELECTRON_RUN_AS_NODE' || key === 'NODE_OPTIONS' || key === 'NODE_UNIQUE_ID') continue
    if (key.startsWith('NODE_CHANNEL_') || key.startsWith('ELECTRON_') || key.startsWith('DSH_')) continue
    env[key] = value
  }
  return env
}

/**
 * Resolve the Electron main process that owns this Host, when running in the
 * packaged macOS Desktop app. Returns null in a plain browser/Web Host, on
 * other systems, or if the runtime markers do not line up.
 */
export function detectDesktopControl(options = {}) {
  const platform = options.platform ?? process.platform
  const electron = options.electron ?? process.versions?.electron
  const hasIpc = options.hasIpc ?? (typeof process.send === 'function')
  const execPath = options.execPath ?? process.execPath
  const ppid = options.ppid ?? process.ppid
  const hostPid = options.hostPid ?? process.pid
  const existsSync = options.existsSync ?? nodeExistsSync

  if (platform !== 'darwin' || !electron || !hasIpc) return null
  const mainPid = Number(ppid)
  if (!Number.isSafeInteger(mainPid) || mainPid <= 1) return null
  const appPath = path.resolve(path.dirname(execPath), '..', '..')
  if (!appPath.endsWith('.app')) return null
  try {
    if (!existsSync(appPath)) return null
  } catch {
    return null
  }
  return { mainPid, hostPid: Number(hostPid), appPath, binaryPath: execPath }
}

/**
 * Build the detached shell script for a confirmed app action.
 *
 * The user has already confirmed interrupting active work when applicable.
 * We deliberately send SIGKILL to Electron main: SIGTERM is turned into
 * `app.quit()` by Electron, which would make DSH show a second quit dialog.
 * The Host is a child process with an IPC channel: once Main disappears it
 * receives `disconnect` and performs its own graceful shutdown (including
 * plugin disposal / caffeinate cleanup).
 */
export function buildAppActionScript(action, target) {
  if (action !== 'close' && action !== 'restart') throw new Error('unknown app action')
  const mainPid = Number(target?.mainPid)
  const hostPid = Number(target?.hostPid)
  const appPath = typeof target?.appPath === 'string' ? target.appPath : ''
  const binaryPath = typeof target?.binaryPath === 'string' ? target.binaryPath : ''
  if (!Number.isSafeInteger(mainPid) || mainPid <= 1) throw new Error('invalid Electron main pid')
  if (!Number.isSafeInteger(hostPid) || hostPid <= 1) throw new Error('invalid Host pid')
  if (action === 'restart' && !appPath.endsWith('.app')) throw new Error('invalid app bundle path')
  if (action === 'restart' && !binaryPath.startsWith('/')) throw new Error('invalid Electron binary path')

  const lines = [
    // Belt-and-braces: even if a caller forgets to pass the cleaned env, the
    // helper itself must not forward Electron Node mode / old Node IPC vars.
    'unset ELECTRON_RUN_AS_NODE NODE_OPTIONS NODE_UNIQUE_ID NODE_CHANNEL_FD NODE_CHANNEL_SERIALIZATION_MODE',
    'sleep 0.35',
    `kill -KILL ${mainPid} 2>/dev/null || true`,
    'n=0',
    `while kill -0 ${mainPid} 2>/dev/null && [ "$n" -lt 30 ]; do sleep 0.2; n=$((n + 1)); done`,
    `if kill -0 ${mainPid} 2>/dev/null; then kill -KILL ${mainPid} 2>/dev/null || true; sleep 0.5; fi`,
    `if kill -0 ${mainPid} 2>/dev/null; then exit 1; fi`,
    'm=0',
    `while kill -0 ${hostPid} 2>/dev/null && [ "$m" -lt 50 ]; do sleep 0.2; m=$((m + 1)); done`,
    `if kill -0 ${hostPid} 2>/dev/null; then kill -KILL ${hostPid} 2>/dev/null || true; fi`,
    'sleep 0.5',
    `if kill -0 ${hostPid} 2>/dev/null; then exit 1; fi`,
  ]
  if (action === 'restart') {
    lines.push(
      'attempt=0',
      'while [ "$attempt" -lt 3 ]; do',
      // Plain `open` restarts like clicking the Dock icon once. The caller must
      // spawn this helper with buildDesktopLaunchEnv(...) so `open` does not
      // forward ELECTRON_RUN_AS_NODE=1 into the newly launched GUI app.
      `  /usr/bin/open -a ${shellQuote(appPath)} >/dev/null 2>&1 || /usr/bin/open -b com.deepseek.dsh >/dev/null 2>&1`,
      '  t=0',
      // Give a cold start up to 10 seconds without sending extra open events.
      '  while [ "$t" -lt 20 ]; do',
      '    sleep 0.5',
      `    if /bin/ps -axww -o command= | /usr/bin/grep -Fxq ${shellQuote(binaryPath)}; then`,
      // Require the new main to survive for two more seconds, then nudge it
      // once via the same idempotent open path as clicking the Dock icon.
      '      sleep 2',
      `      if /bin/ps -axww -o command= | /usr/bin/grep -Fxq ${shellQuote(binaryPath)}; then`,
      '        sleep 0.8',
      `        /usr/bin/open -a ${shellQuote(appPath)} >/dev/null 2>&1 || true`,
      '        exit 0',
      '      fi',
      '      break',
      '    fi',
      '    t=$((t + 1))',
      '  done',
      '  attempt=$((attempt + 1))',
      '  sleep 1',
      'done',
      'exit 1',
    )
  }
  return lines.join('\n')
}
