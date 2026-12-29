/**
 * dsh-awake-for-macos — client half.
 * Built with the official @radix-ui/themes components + Lucide icons.
 * Source of truth: ui/src/client.jsx; bundle with `npm run build:ui`.
 */
import * as React from 'react'
import { createPortal } from 'react-dom'
import {
  AlertDialog,
  Badge,
  Box,
  Button,
  Callout,
  Card,
  Flex,
  Heading,
  IconButton,
  SegmentedControl,
  Select,
  Separator,
  Spinner,
  Switch,
  Text,
  Theme,
  Tooltip,
} from '@radix-ui/themes'
import {
  ChevronDown,
  CircleAlert,
  Info,
  RefreshCw,
  RotateCw,
  Sun as LucideSun,
  TriangleAlert,
} from 'lucide-react'
import { ZH, EN } from './locales.js'
import CSS from 'virtual:awake-css'

const h = React.createElement
const Fragment = React.Fragment

const NS = 'dsh-awake-for-macos'
const STATE_ROUTE = '/dsh-awake-for-macos/state'
const CONFIG_ROUTE = '/dsh-awake-for-macos/config'
const APP_ACTION_ROUTE = '/dsh-awake-for-macos/app-action'
const MENU_COMMANDS_ROUTE = '/dsh-awake-for-macos/menu/commands'
const POLL_MS = 2000
const MODES = ['off', 'always', 'task']
const GRACE_OPTIONS = [0, 15, 30, 60, 120, 300]

let localeService
let translate = (key, params) => {
  const template = ZH[key] ?? EN[key] ?? key
  if (params === undefined || params === null) return template
  return String(template).replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  )
}

// ------------------------------------------------------------------ state store
let sharedState = null
const stateListeners = new Set()

function publish(next) {
  sharedState = next
  for (const listener of stateListeners) {
    try {
      listener(next)
    } catch {
      /* one component must not break the others */
    }
  }
}

async function fetchState() {
  const response = await fetch(STATE_ROUTE, { cache: 'no-store' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return await response.json()
}

async function saveConfig(patch) {
  const response = await fetch(CONFIG_ROUTE, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(body && body.error ? body.error : `HTTP ${response.status}`)
  publish(body)
  return body
}

function useAwakeState() {
  const [state, setState] = React.useState(sharedState)
  const [error, setError] = React.useState('')
  React.useEffect(() => {
    let alive = true
    let loading = false
    const listener = (next) => {
      if (alive) setState(next)
    }
    stateListeners.add(listener)
    if (sharedState !== null) setState(sharedState)
    const load = async () => {
      if (loading) return
      loading = true
      try {
        const next = await fetchState()
        if (!alive) return
        setError('')
        publish(next)
      } catch (e) {
        if (alive) setError(String(e && e.message ? e.message : e))
      } finally {
        loading = false
      }
    }
    void load()
    const timer = setInterval(() => { void load() }, POLL_MS)
    return () => {
      alive = false
      stateListeners.delete(listener)
      clearInterval(timer)
    }
  }, [])
  return { state, error }
}

function useUpdate() {
  const [saving, setSaving] = React.useState(false)
  const [saveError, setSaveError] = React.useState('')
  const savingRef = React.useRef(false)
  const update = async (patch) => {
    if (savingRef.current) return null
    savingRef.current = true
    setSaving(true)
    setSaveError('')
    try {
      return await saveConfig(patch)
    } catch (e) {
      setSaveError(String(e && e.message ? e.message : e))
      return null
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }
  return { saving, saveError, update }
}

function useT() {
  const [, bump] = React.useReducer((x) => x + 1, 0)
  React.useEffect(() => {
    if (localeService === undefined || typeof localeService.subscribe !== 'function') return undefined
    return localeService.subscribe(() => bump())
  }, [])
  return translate
}

function useDsDarkTheme() {
  const read = () => typeof document !== 'undefined' && document.body.hasAttribute('data-ds-dark-theme')
  const [dark, setDark] = React.useState(read)
  React.useEffect(() => {
    const update = () => setDark(read())
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
    return () => observer.disconnect()
  }, [])
  return dark
}

// Radix Themes root: inherits the DSH dark/light mode, uses Radix's official
// default accent (indigo) and slate gray, so all controls match the playground.
function AwakeTheme({ asChild = false, children }) {
  const dark = useDsDarkTheme()
  return (
    <Theme
      asChild={asChild}
      appearance={dark ? 'dark' : 'light'}
      accentColor="indigo"
      grayColor="slate"
      panelBackground="solid"
      radius="medium"
      scaling="100%"
      hasBackground={false}
    >
      {children}
    </Theme>
  )
}

// ---------------------------------------------------------------------- icons
function SunIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="awake-sun" focusable="false" style={{ display: 'block', flex: '0 0 auto' }} aria-hidden="true">
      <defs>
        <radialGradient id="awake-sun-vertex" cx="36%" cy="28%" r="78%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
          <stop offset="48%" stopColor="#ffffff" stopOpacity={0.08} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0.16} />
        </radialGradient>
      </defs>
      <circle cx={12} cy={12} r={4.6} fill="currentColor" />
      <circle cx={12} cy={12} r={4.6} fill="url(#awake-sun-vertex)" />
      <path
        d="M12 4.1V1.75M17.586 6.414l1.662-1.662M19.9 12h2.35M17.586 17.586l1.662 1.662M12 19.9v2.35M6.414 17.586l-1.662 1.662M4.1 12H1.75M6.414 6.414 4.752 4.752"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </svg>
  )
}

function SettingsNavIcon({ size = 16, active = false }) {
  const dark = useDsDarkTheme()
  return (
    <span className="awake-nav-icon" data-active={active ? '1' : '0'} style={{ color: dark ? '#fbbf24' : '#b45309', opacity: active ? 1 : 0.9 }}>
      <LucideSun size={size} strokeWidth={2} style={{ color: dark ? '#fbbf24' : '#b45309' }} aria-hidden="true" />
    </span>
  )
}

function InfoTip({ text }) {
  return (
    <Tooltip content={text}>
      <IconButton
        variant="ghost"
        color="gray"
        size="1"
        radius="full"
        aria-label={text}
        className="awake-info-btn"
      >
        <Info size={14} strokeWidth={1.9} aria-hidden="true" />
      </IconButton>
    </Tooltip>
  )
}

function statusInfo(state, t) {
  switch (state.phase) {
    case 'unsupported':
      return { text: t('status.unsupported'), tone: 'off' }
    case 'off':
      return { text: t('status.off'), tone: 'off' }
    case 'always':
      return { text: t('status.always'), tone: 'on' }
    case 'task':
      return { text: t('status.task'), tone: 'on' }
    case 'grace':
      return { text: t('status.grace', { s: Math.max(1, Math.ceil((state.graceRemainingMs || 0) / 1000)) }), tone: 'warn' }
    case 'idle':
      return { text: t('status.idle'), tone: 'off' }
    case 'error':
      return { text: t('status.error', { error: state.helperError || t('status.unknownError') }), tone: 'error' }
    case 'starting':
      return { text: t('status.starting'), tone: 'warn' }
    default:
      return { text: '', tone: 'off' }
  }
}

function modeLabel(mode, t) {
  return t(`mode.${mode}.short`)
}

function appActionError(code, t) {
  if (code === 'action-pending') return t('app.errorPending')
  if (code === 'desktop-unavailable') return t('app.errorDesktop')
  return t('app.error', { error: code })
}

// --------------------------------------------------------------- app actions UI
function findAccountTrigger() {
  return document.querySelector('[data-slot="settings.launcher"] button[aria-haspopup="menu"][aria-expanded="true"]')
}

// DSH's account menu is built in and has no public menu-item slot. Attach the
// app-level operations to the open account menu (after Settings, before
// Feedback) using its real ARIA menu structure so they stay global across
// panels, keep host keyboard navigation, and visually match the DSH rows.
function GlobalAppActions() {
  const t = useT()
  const { state } = useAwakeState()
  const [menuTarget, setMenuTarget] = React.useState(null)
  const menuTargetRef = React.useRef(null)
  const [confirmActive, setConfirmActive] = React.useState(null)
  const [busy, setBusy] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [errorText, setErrorText] = React.useState('')

  const desktopAvailable = state?.desktopActions === true

  const closeAccountMenu = React.useCallback(() => {
    const trigger = findAccountTrigger()
    if (trigger instanceof HTMLElement) trigger.click()
  }, [])

  React.useEffect(() => {
    const clearTarget = () => {
      if (menuTargetRef.current) {
        menuTargetRef.current.remove()
        menuTargetRef.current = null
        setMenuTarget(null)
      }
    }
    const findMenuTarget = () => {
      if (!findAccountTrigger()) { clearTarget(); return }
      const menus = [...document.querySelectorAll('[role="menu"]')]
        .filter((menu) => menu.getAttribute('aria-hidden') !== 'true' && menu.querySelector('button[role="menuitem"]'))
      const menu = menus[menus.length - 1]
      if (!menu) { clearTarget(); return }
      const firstItem = menu.querySelector('button[role="menuitem"]')
      const wrap = firstItem?.parentElement
      const viewport = wrap?.parentElement
      if (!wrap || !viewport) { clearTarget(); return }
      if (menuTargetRef.current?.isConnected && menuTargetRef.current.parentElement === viewport) return
      if (menuTargetRef.current) menuTargetRef.current.remove()
      const container = document.createElement('div')
      container.className = 'awake-account-actions'
      container.setAttribute('data-awake-account-actions', '1')
      wrap.insertAdjacentElement('afterend', container)
      menuTargetRef.current = container
      setMenuTarget(container)
    }
    let scheduled = false
    const schedule = () => {
      if (scheduled) return
      scheduled = true
      requestAnimationFrame(() => {
        scheduled = false
        findMenuTarget()
      })
    }
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'] })
    findMenuTarget()
    return () => {
      observer.disconnect()
      if (menuTargetRef.current) {
        menuTargetRef.current.remove()
        menuTargetRef.current = null
      }
      setMenuTarget(null)
    }
  }, [])

  React.useEffect(() => {
    if (!pending) return undefined
    const timer = setTimeout(() => {
      setPending(false)
      setErrorText(t('app.noResponse'))
    }, 45000)
    return () => clearTimeout(timer)
  }, [pending, t])

  const post = async (action, confirmed) => {
    const response = await fetch(APP_ACTION_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, confirmed }),
    })
    const body = await response.json().catch(() => null)
    return { response, body }
  }

  const requestRestart = async () => {
    if (busy || pending) return
    closeAccountMenu()
    if (!desktopAvailable) return
    setErrorText('')
    setBusy(true)
    try {
      const { response, body } = await post('restart', false)
      if (response.status === 409 && body && body.error === 'active-tasks') {
        setConfirmActive(body.active || {})
        return
      }
      if (!response.ok) {
        setErrorText(appActionError(body && body.error ? body.error : `HTTP ${response.status}`, t))
        return
      }
      setPending(true)
    } catch (error) {
      setErrorText(appActionError(String(error && error.message ? error.message : error), t))
    } finally {
      setBusy(false)
    }
  }

  const confirmRestart = async () => {
    if (busy || confirmActive === null) return
    setBusy(true)
    try {
      const { response, body } = await post('restart', true)
      if (!response.ok) {
        setConfirmActive(null)
        setErrorText(appActionError(body && body.error ? body.error : `HTTP ${response.status}`, t))
        return
      }
      setConfirmActive(null)
      setPending(true)
    } catch (error) {
      setConfirmActive(null)
      setErrorText(appActionError(String(error && error.message ? error.message : error), t))
    } finally {
      setBusy(false)
    }
  }

  const describeTasks = (active) => {
    const parts = []
    if ((active?.runningAgents ?? 0) > 0) parts.push(t('app.task.agents', { n: active.runningAgents }))
    if ((active?.queuedMessages ?? 0) > 0) parts.push(t('app.task.queued', { n: active.queuedMessages }))
    if ((active?.liveJobs ?? 0) > 0) parts.push(t('app.task.jobs', { n: active.liveJobs }))
    return parts.join(t('app.listSep'))
  }

  const disabled = busy || pending
  const menuRows = (
    <Fragment>
      <div className="awake-account-item-wrap">
        <button
          type="button"
          role="menuitem"
          className="awake-account-item"
          disabled={disabled}
          onClick={() => {
            closeAccountMenu()
            window.location.reload()
          }}
        >
          <span className="awake-account-icon" aria-hidden="true"><RefreshCw size={14} strokeWidth={1.8} /></span>
          <span className="awake-account-label">{t('app.refresh')}</span>
        </button>
      </div>
      <div className="awake-account-item-wrap">
        <button
          type="button"
          role="menuitem"
          className="awake-account-item"
          disabled={disabled}
          onClick={() => { void requestRestart() }}
        >
          <span className="awake-account-icon" aria-hidden="true"><RotateCw size={14} strokeWidth={1.8} /></span>
          <span className="awake-account-label">{t('app.restart')}</span>
        </button>
      </div>
    </Fragment>
  )

  return (
    <Fragment>
      {menuTarget && desktopAvailable ? createPortal(menuRows, menuTarget) : null}
      <AwakeTheme asChild>
        <span className="awake-global-root">
          <AlertDialog.Root
            open={confirmActive !== null}
            onOpenChange={(next) => {
              if (!next && !busy) setConfirmActive(null)
            }}
          >
            <AlertDialog.Content maxWidth="430px" size="3" data-awake-modal="1">
              <Flex gap="3" align="start">
                <Flex align="center" justify="center" className="awake-dialog-icon" aria-hidden="true">
                  <TriangleAlert size={18} strokeWidth={2} />
                </Flex>
                <Flex direction="column" gap="2" style={{ minWidth: 0 }}>
                  <AlertDialog.Title>{t('app.confirmTitle')}</AlertDialog.Title>
                  <AlertDialog.Description size="2">
                    {confirmActive !== null
                      ? t('app.confirmRestart', { tasks: describeTasks(confirmActive) })
                      : ''}
                  </AlertDialog.Description>
                </Flex>
              </Flex>
              <Flex gap="3" justify="end" mt="4">
                <AlertDialog.Cancel asChild>
                  <Button variant="soft" color="indigo" disabled={busy}>{t('app.cancel')}</Button>
                </AlertDialog.Cancel>
                <Button variant="solid" color="indigo" disabled={busy} onClick={() => { void confirmRestart() }}>
                  {busy ? <Spinner size="1" /> : null}
                  {t('app.confirmRestartBtn')}
                </Button>
              </Flex>
            </AlertDialog.Content>
          </AlertDialog.Root>
          <AlertDialog.Root
            open={errorText !== ''}
            onOpenChange={(next) => { if (!next) setErrorText('') }}
          >
            <AlertDialog.Content maxWidth="430px" size="3" data-awake-modal="1">
              <AlertDialog.Title>{t('app.errorTitle')}</AlertDialog.Title>
              <AlertDialog.Description size="2">{errorText}</AlertDialog.Description>
              <Flex gap="3" justify="end" mt="4">
                <AlertDialog.Action asChild>
                  <Button variant="soft" color="indigo" onClick={() => setErrorText('')}>{t('app.ok')}</Button>
                </AlertDialog.Action>
              </Flex>
            </AlertDialog.Content>
          </AlertDialog.Root>
        </span>
      </AwakeTheme>
    </Fragment>
  )
}

// ---------------------------------------------------------- top-right sun control
function QuickControl() {
  const t = useT()
  const { state, error: pollError } = useAwakeState()
  const { saving, saveError, update } = useUpdate()
  const [open, setOpen] = React.useState(false)
  const rootRef = React.useRef(null)

  React.useEffect(() => {
    if (!open) return undefined
    const isOwnSurface = (target) => {
      if (!(target instanceof Node)) return false
      if (rootRef.current?.contains(target)) return true
      return target instanceof Element && target.closest('[data-awake-modal], [role="alertdialog"]') !== null
    }
    const onOutside = (event) => {
      const target = event.target
      if (isOwnSurface(target)) return
      setOpen(false)
    }
    const onFocusIn = (event) => {
      if (isOwnSurface(event.target)) return
      setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (document.querySelector('[data-awake-modal], [role="alertdialog"]')) return
      setOpen(false)
    }
    // Listen in the window capture phase and keep mousedown/click/focusin
    // fallbacks: host components or plugins may stop pointer events before
    // they reach document, and keyboard/touch navigation can skip pointerdown.
    window.addEventListener('pointerdown', onOutside, true)
    window.addEventListener('mousedown', onOutside, true)
    window.addEventListener('click', onOutside, true)
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn, true)
    return () => {
      window.removeEventListener('pointerdown', onOutside, true)
      window.removeEventListener('mousedown', onOutside, true)
      window.removeEventListener('click', onOutside, true)
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn, true)
    }
  }, [open])

  if (!state) return null

  const on = state.mode !== 'off'
  const locked = saving || !state.supported
  const info = statusInfo(state, t)

  const toggle = () => {
    if (locked) return
    setOpen(false)
    const nextMode = on ? 'off' : (state.lastMode || 'task')
    void update({ mode: nextMode })
  }

  const chooseMode = (mode) => {
    if (locked || mode === state.mode) return
    void update({ mode })
  }

  const popover = open ? (
    <Card className="awake-pop" role="dialog" aria-label={t('quick.more')} data-awake-pop="1" size="2" variant="surface">
      <Flex direction="column" gap="3">
        <Flex align="center" justify="between" gap="2">
          <Text size="2" weight="medium">{t('quick.label')}</Text>
          <Badge color={on ? 'amber' : 'gray'} variant="soft" radius="full" size="1">{modeLabel(state.mode, t)}</Badge>
        </Flex>
        <Flex align="center" gap="2" className="awake-pop-status">
          <span className={`awake-dot awake-tone-${info.tone}`} />
          <Text size="1" color="gray">{info.text}</Text>
        </Flex>
        <SegmentedControl.Root
          value={state.mode}
          onValueChange={chooseMode}
          disabled={locked}
          size="2"
          variant="surface"
          radius="medium"
          style={{ width: '100%' }}
          aria-label={t('settings.modeTitle')}
        >
          {MODES.map((mode) => (
            <SegmentedControl.Item key={mode} value={mode} title={t(`mode.${mode}.desc`)}>
              {modeLabel(mode, t)}
            </SegmentedControl.Item>
          ))}
        </SegmentedControl.Root>
        <Text as="p" size="1" color="gray" className="awake-pop-desc">{t(`mode.${state.mode}.desc`)}</Text>
        <Separator size="4" />
        <Flex align="center" justify="between" gap="3">
          <Flex direction="column" gap="1" style={{ minWidth: 0 }}>
            <Flex align="center" gap="1">
              <Text size="2" weight="medium">{t('settings.display')}</Text>
              <InfoTip text={t('settings.displayTip')} />
            </Flex>
            <Text size="1" color="gray">{t(state.allowDisplaySleep ? 'settings.displayDescOn' : 'settings.displayDescOff')}</Text>
          </Flex>
          <Switch
            checked={state.allowDisplaySleep}
            onCheckedChange={(checked) => { void update({ allowDisplaySleep: checked }) }}
            disabled={locked}
            size="2"
            variant="surface"
            radius="full"
            aria-label={t('settings.display')}
          />
        </Flex>
        {saveError || pollError ? (
          <Callout.Root color="red" variant="soft" size="1" role="alert" className="awake-callout">
            <Callout.Icon><CircleAlert size={14} aria-hidden="true" /></Callout.Icon>
            <Callout.Text>
              {saveError ? t('settings.saveError', { error: saveError }) : t('settings.loadFailed', { error: pollError })}
            </Callout.Text>
          </Callout.Root>
        ) : null}
      </Flex>
    </Card>
  ) : null

  return (
    <AwakeTheme asChild>
      <div className="awake-quick" ref={rootRef} data-on={on ? '1' : '0'} data-awake-quick="1">
        <span className="awake-sun-wrap">
          <Tooltip content={`${t('quick.label')} · ${info.text}`} side="bottom" align="end">
            <IconButton
              className="awake-sun-btn"
              variant={on ? 'soft' : 'ghost'}
              color={on ? 'amber' : 'gray'}
              size="2"
              radius="medium"
              aria-label={t('quick.label')}
              aria-pressed={on}
              disabled={locked}
              onClick={toggle}
            >
              <SunIcon />
            </IconButton>
          </Tooltip>
        </span>
        <Tooltip content={t('quick.more')}>
          <IconButton
            className="awake-caret-btn"
            variant="ghost"
            color="gray"
            size="1"
            radius="medium"
            aria-label={t('quick.more')}
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown size={13} strokeWidth={2.2} aria-hidden="true" />
          </IconButton>
        </Tooltip>
        {popover}
      </div>
    </AwakeTheme>
  )
}

// ----------------------------------------------------------------- settings page
function SettingsSection() {
  const t = useT()
  const { state, error: pollError } = useAwakeState()
  const { saving, saveError, update } = useUpdate()

  if (!state) {
    return (
      <AwakeTheme asChild>
        <div className="awake-settings" data-awake-settings="1">
          <Flex align="center" gap="3">
            <Flex align="center" justify="center" className="awake-page-icon"><SunIcon size={18} /></Flex>
            <Box>
              <Heading as="h1" size="5" mb="1">{t('settings.title')}</Heading>
              <Text size="2" color="gray">{t('settings.subtitle')}</Text>
            </Box>
          </Flex>
          <Flex align="center" gap="2">
            {pollError ? null : <Spinner size="2" />}
            <Text size="1" color={pollError ? 'red' : 'gray'}>
              {pollError ? t('settings.loadFailed', { error: pollError }) : t('settings.loading')}
            </Text>
          </Flex>
        </div>
      </AwakeTheme>
    )
  }

  const info = statusInfo(state, t)
  const locked = saving || !state.supported
  const graceValues = GRACE_OPTIONS.includes(state.graceSeconds)
    ? GRACE_OPTIONS
    : [...GRACE_OPTIONS, state.graceSeconds].sort((a, b) => a - b)
  const graceLabel = (seconds) => {
    const key = `grace.${seconds}`
    const label = t(key)
    return label === key ? `${seconds}s` : label
  }

  return (
    <AwakeTheme asChild>
      <div className="awake-settings" data-awake-settings="1">
        <Flex align="center" gap="3">
          <Flex align="center" justify="center" className="awake-page-icon"><SunIcon size={18} /></Flex>
          <Box>
            <Heading as="h1" size="5" mb="1">{t('settings.title')}</Heading>
            <Text size="2" color="gray">{t('settings.subtitle')}</Text>
          </Box>
        </Flex>

        <Card variant="surface" size="2" className="awake-card">
          <Flex direction="column" gap="2" aria-live="polite">
            <Flex align="center" gap="2">
              <span className={`awake-dot awake-tone-${info.tone}`} />
              <Text size="2" weight="medium">{info.text}</Text>
            </Flex>
            <Text size="1" color="gray" className="awake-status-meta">
              {t('status.meta', { agents: state.runningAgents, jobs: state.liveJobs }) +
                (state.helperPid !== null && state.helperPid !== undefined ? ` · caffeinate PID ${state.helperPid}` : '')}
            </Text>
          </Flex>
        </Card>

        <Card variant="surface" size="2" className="awake-card">
          <Flex direction="column" gap="3">
            <Heading as="h2" size="2" weight="medium">{t('settings.modeTitle')}</Heading>
            <SegmentedControl.Root
              value={state.mode}
              onValueChange={(mode) => { if (mode !== state.mode) void update({ mode }) }}
              disabled={locked}
              size="2"
              variant="surface"
              radius="medium"
              style={{ width: '100%' }}
              aria-label={t('settings.modeTitle')}
            >
              {MODES.map((mode) => (
                <SegmentedControl.Item key={mode} value={mode} title={t(`mode.${mode}.desc`)}>
                  {modeLabel(mode, t)}
                </SegmentedControl.Item>
              ))}
            </SegmentedControl.Root>
            <Text as="p" size="1" color="gray" className="awake-pop-desc">{t(`mode.${state.mode}.desc`)}</Text>
          </Flex>
        </Card>

        <Card variant="surface" size="2" className="awake-card">
          <Flex direction="column" gap="3">
            <Heading as="h2" size="2" weight="medium">{t('settings.displayTitle')}</Heading>
            <Flex align="center" justify="between" gap="4">
              <Flex direction="column" gap="1" style={{ minWidth: 0 }}>
                <Flex align="center" gap="1">
                  <Text size="2" weight="medium">{t('settings.display')}</Text>
                  <InfoTip text={t('settings.displayTip')} />
                </Flex>
                <Text size="1" color="gray">
                  {t(state.allowDisplaySleep ? 'settings.displayDescOn' : 'settings.displayDescOff')}
                </Text>
              </Flex>
              <Switch
                checked={state.allowDisplaySleep}
                onCheckedChange={(checked) => { void update({ allowDisplaySleep: checked }) }}
                disabled={locked}
                size="2"
                variant="surface"
                radius="full"
                aria-label={t('settings.display')}
              />
            </Flex>
            {state.mode === 'task' ? (
              <Fragment>
                <Separator size="4" />
                <Flex align="center" justify="between" gap="4">
                  <Flex direction="column" gap="1" style={{ minWidth: 0 }}>
                    <Text size="2" weight="medium">{t('settings.graceLabel')}</Text>
                    <Text size="1" color="gray">{t('settings.graceDesc')}</Text>
                  </Flex>
                  <Select.Root
                    value={String(state.graceSeconds)}
                    onValueChange={(value) => { void update({ graceSeconds: Number(value) }) }}
                    disabled={locked}
                  >
                    <Select.Trigger
                      variant="surface"
                      size="2"
                      radius="medium"
                      aria-label={t('settings.graceLabel')}
                      style={{ minWidth: 108 }}
                    />
                    <Select.Content position="popper" sideOffset={4}>
                      {graceValues.map((seconds) => (
                        <Select.Item key={seconds} value={String(seconds)}>
                          {graceLabel(seconds)}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Root>
                </Flex>
              </Fragment>
            ) : null}
          </Flex>
        </Card>

        <Card variant="surface" size="2" className="awake-card">
          <Flex direction="column" gap="3">
            <Heading as="h2" size="2" weight="medium">{t('settings.menuBarTitle')}</Heading>
            <Flex align="center" justify="between" gap="4">
              <Flex direction="column" gap="1" style={{ minWidth: 0 }}>
                <Text size="2" weight="medium">{t('settings.menuBar')}</Text>
                <Text size="1" color="gray">
                  {t(state.menuBarAvailable === false
                    ? 'settings.menuBarUnavailable'
                    : state.showInMenuBar !== false ? 'settings.menuBarDescOn' : 'settings.menuBarDescOff')}
                </Text>
              </Flex>
              <Switch
                checked={state.showInMenuBar !== false}
                onCheckedChange={(checked) => { void update({ showInMenuBar: checked }) }}
                disabled={locked || state.menuBarAvailable === false}
                size="2"
                variant="surface"
                radius="full"
                aria-label={t('settings.menuBar')}
              />
            </Flex>
            <Separator size="4" />
            <Flex align="center" justify="between" gap="4">
              <Flex direction="column" gap="1" style={{ minWidth: 0 }}>
                <Text size="2" weight="medium">{t('settings.attentionAnimation')}</Text>
                <Text size="1" color="gray">{t('settings.attentionAnimationDesc')}</Text>
              </Flex>
              <Switch
                checked={state.attentionAnimation !== false}
                onCheckedChange={(checked) => { void update({ attentionAnimation: checked }) }}
                disabled={locked || state.menuBarAvailable === false || state.showInMenuBar === false}
                size="2"
                variant="surface"
                radius="full"
                aria-label={t('settings.attentionAnimation')}
              />
            </Flex>
          </Flex>
        </Card>

        {saveError || pollError ? (
          <Callout.Root color="red" variant="soft" size="1" role="alert" className="awake-callout">
            <Callout.Icon><CircleAlert size={14} aria-hidden="true" /></Callout.Icon>
            <Callout.Text>
              {saveError
                ? t('settings.saveError', { error: saveError })
                : t('settings.loadFailed', { error: pollError })}
            </Callout.Text>
          </Callout.Root>
        ) : null}
        {state.configWritable === false ? (
          <Callout.Root color="amber" variant="soft" size="1">
            <Callout.Text>{t('settings.persistWarning')}</Callout.Text>
          </Callout.Root>
        ) : null}
        <Text as="p" size="1" color="gray" className="awake-foot">{t('settings.footer')}</Text>
      </div>
    </AwakeTheme>
  )
}

// ------------------------------------------------------------------- bootstrap
export function apply(ctx) {
  const locale = ctx.get('locale')
  localeService = locale
  if (locale !== undefined) {
    try {
      translate = locale.bind(NS)
    } catch {
      /* keep the bundled Chinese fallback */
    }
    try {
      ctx.effect(() => {
        const disposers = [
          locale.register(NS, 'zh', ZH),
          locale.register(NS, 'en', EN),
        ]
        return () => {
          for (const dispose of disposers) {
            try {
              if (typeof dispose === 'function') dispose()
            } catch {
              /* ignore cleanup errors */
            }
          }
        }
      }, 'dsh-awake-for-macos: locale')
    } catch (error) {
      console.warn('dsh-awake-for-macos: locale registration failed', error)
    }
  }

  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.dshAwakeMode = '1'
    style.textContent = CSS
    document.head.appendChild(style)
    return () => style.remove()
  }, 'dsh-awake-for-macos: styles')

  // Commands from the native macOS menu-bar helper are picked up here and
  // executed in the DSH client, where workspace navigation and reload live.
  ctx.effect(() => {
    let stopped = false
    let busy = false
    const handleCommands = (commands) => {
      for (const command of commands) {
        if (!command || typeof command !== 'object') continue
        if (command.type === 'reload') {
          window.location.reload()
          return
        }
        if (command.type === 'open-session' && typeof command.sessionId === 'string' && command.sessionId !== '') {
          let workspace = ctx.uiWorkspace
          if (!workspace) {
            try {
              workspace = ctx.get('uiWorkspace')
            } catch {
              workspace = undefined
            }
          }
          if (typeof workspace?.openSession === 'function') {
            workspace.openSession(command.sessionId)
          } else {
            console.warn('dsh-awake-for-macos: uiWorkspace.openSession is unavailable')
          }
        }
      }
    }
    const poll = async () => {
      if (stopped || busy) return
      busy = true
      try {
        const response = await fetch(MENU_COMMANDS_ROUTE, { cache: 'no-store' })
        if (response.ok) {
          const body = await response.json()
          if (stopped) return
          if (Array.isArray(body?.commands) && body.commands.length > 0) handleCommands(body.commands)
        }
      } catch {
        /* Host may be restarting; try again on the next tick */
      } finally {
        busy = false
      }
    }
    const timer = setInterval(() => { void poll() }, 700)
    void poll()
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, 'dsh-awake-for-macos: menu bar commands')

  ctx.slots.inject('conversation.session.header.utilities', () =>
    ctx.slots.register(
      {
        name: 'conversation.session.header.utilities',
        id: 'dsh-awake-for-macos',
        order: 120,
        label: () => translate('quick.label'),
      },
      QuickControl,
    ),
  )

  ctx.slots.inject('settings.section', () =>
    ctx.slots.register(
      {
        name: 'settings.section',
        id: 'dsh-awake-for-macos',
        order: 15,
        label: () => translate('settings.title'),
      },
      SettingsSection,
    ),
  )

  ctx.slots.inject('settings.section.icon', () =>
    ctx.slots.register(
      {
        name: 'settings.section.icon',
        id: 'dsh-awake-for-macos',
        label: () => translate('settings.title'),
      },
      SettingsNavIcon,
    ),
  )

  ctx.slots.inject('shell.overlay', () =>
    ctx.slots.register(
      {
        name: 'shell.overlay',
        id: 'dsh-awake-for-macos-app-actions',
        order: 120,
        label: () => translate('app.restart'),
      },
      GlobalAppActions,
    ),
  )
}

export const inject = ['slots', 'locale', 'uiWorkspace']
