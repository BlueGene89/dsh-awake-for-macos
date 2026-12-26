import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAppActionScript,
  buildDesktopLaunchEnv,
  detectDesktopControl,
  shellQuote,
} from '../lib/app-control.js'

const TARGET = {
  mainPid: 40949,
  hostPid: 40969,
  appPath: '/Applications/DeepSeek Harness.app',
  binaryPath: '/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness',
}

test('shellQuote keeps spaces and embedded single quotes in one shell word', () => {
  assert.equal(shellQuote('/Applications/DeepSeek Harness.app'), "'/Applications/DeepSeek Harness.app'")
  assert.equal(shellQuote("a'b"), "'a'\\''b'")
})

test('buildDesktopLaunchEnv strips Electron Node mode and old DSH session variables', () => {
  const env = buildDesktopLaunchEnv({
    HOME: '/Users/tester',
    PATH: '/usr/bin:/bin',
    LANG: 'zh_CN.UTF-8',
    ELECTRON_RUN_AS_NODE: '1',
    ELECTRON_ENABLE_LOGGING: '1',
    DSH_WEB_URL: 'http://127.0.0.1:63919',
    DSH_PROFILE: 'desktop',
    DSH_SESSION_ID: 'session-old',
    NODE_OPTIONS: '--max-old-space-size=512',
    NODE_UNIQUE_ID: '12',
    NODE_CHANNEL_FD: '27',
    NODE_CHANNEL_SERIALIZATION_MODE: 'advanced',
    EXTRA_USER_VAR: 'kept',
    UNSET_VALUE: undefined,
  })
  assert.deepEqual(env, {
    HOME: '/Users/tester',
    PATH: '/usr/bin:/bin',
    LANG: 'zh_CN.UTF-8',
    EXTRA_USER_VAR: 'kept',
  })
})

test('desktop control is detected only for the packaged macOS Desktop Host', () => {
  const base = {
    platform: 'darwin',
    electron: '44.11.5',
    hasIpc: true,
    execPath: '/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness',
    ppid: 40949,
    hostPid: 40969,
    existsSync: () => true,
  }
  assert.deepEqual(detectDesktopControl(base), TARGET)
  assert.equal(detectDesktopControl({ ...base, platform: 'linux' }), null)
  assert.equal(detectDesktopControl({ ...base, electron: undefined }), null)
  assert.equal(detectDesktopControl({ ...base, hasIpc: false }), null)
  assert.equal(detectDesktopControl({ ...base, ppid: 1 }), null)
  assert.equal(detectDesktopControl({ ...base, existsSync: () => false }), null)
  assert.equal(detectDesktopControl({ ...base, execPath: '/usr/local/bin/node' }), null)
})

test('close script kills Electron main directly, then waits for and cleans up the Host', () => {
  const script = buildAppActionScript('close', TARGET)
  assert.match(script, /^unset ELECTRON_RUN_AS_NODE NODE_OPTIONS NODE_UNIQUE_ID NODE_CHANNEL_FD NODE_CHANNEL_SERIALIZATION_MODE$/m)
  assert.match(script, /^sleep 0\.35$/m)
  assert.match(script, /^kill -KILL 40949 2>\/dev\/null \|\| true$/m)
  assert.match(script, /^while kill -0 40969 2>\/dev\/null/m)
  assert.doesNotMatch(script, /kill -TERM/)
  assert.doesNotMatch(script, /\/usr\/bin\/open/)
  assert.ok(script.includes('if kill -0 40949 2>/dev/null; then exit 1; fi'))
  assert.ok(script.includes('if kill -0 40969 2>/dev/null; then exit 1; fi'))
})

test('restart script waits for the old Host, then reopens normally and verifies the new main process', () => {
  const script = buildAppActionScript('restart', TARGET)
  const killMain = script.indexOf('kill -KILL 40949')
  const waitHost = script.indexOf('while kill -0 40969')
  const openLine = script.indexOf("/usr/bin/open -a '/Applications/DeepSeek Harness.app'")
  assert.ok(killMain >= 0)
  assert.ok(waitHost > killMain)
  assert.ok(openLine > waitHost)
  // Plain `open` restarts like the Dock icon; -n would force a separate
  // instance and is unnecessary here.
  assert.doesNotMatch(script, /\/usr\/bin\/open[^\n]*\s-n\s/)
  assert.match(script, /while \[ "\$attempt" -lt 3 \]; do/)
  assert.ok(script.includes("grep -Fxq '/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness'"))
  assert.ok(script.includes('/usr/bin/open -b com.deepseek.dsh'))
  assert.ok(script.includes('sleep 2'))
  assert.ok(script.includes("sleep 0.8\n        /usr/bin/open -a '/Applications/DeepSeek Harness.app'"))
  assert.match(script, /exit 1$/)
})

test('app action scripts reject invalid input', () => {
  assert.throws(() => buildAppActionScript('refresh', TARGET), /unknown app action/)
  assert.throws(() => buildAppActionScript('close', { ...TARGET, mainPid: 1 }), /invalid Electron main pid/)
  assert.throws(() => buildAppActionScript('close', { ...TARGET, hostPid: 0 }), /invalid Host pid/)
  assert.throws(() => buildAppActionScript('restart', { ...TARGET, appPath: '/tmp/not-an-app' }), /invalid app bundle path/)
  assert.throws(() => buildAppActionScript('restart', { ...TARGET, binaryPath: '' }), /invalid Electron binary path/)
})
