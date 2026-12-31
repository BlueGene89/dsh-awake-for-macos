# Awake for macOS

[![npm version](https://img.shields.io/npm/v/dsh-awake-for-macos)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![npm downloads](https://img.shields.io/npm/dm/dsh-awake-for-macos?label=npm%20downloads)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![GitHub downloads](https://img.shields.io/github/downloads/BlueGene89/dsh-awake-for-macos/total?label=github%20downloads)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![DSH](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlueGene89%2Fdsh-awake-for-macos%2Fmain%2Fpackage.json&query=%24.engines.dsh&label=DSH&color=blue)](https://github.com/BlueGene89/dsh-awake-for-macos)
[![Release](https://img.shields.io/github/v/release/BlueGene89/dsh-awake-for-macos?label=release)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![License](https://img.shields.io/github/license/BlueGene89/dsh-awake-for-macos?label=license)](https://github.com/BlueGene89/dsh-awake-for-macos/blob/main/LICENSE)


**One sun to keep DeepSeek Harness tasks running while you step away.**

[简体中文](../../README.md) | English | [日本語](README.ja.md) | [Deutsch](README.de.md) | [Español](README.es.md) | [Français](README.fr.md) | [Português](README.pt.md) | [Русский](README.ru.md)

![Awake for macOS menu-bar states](../../assets/menu-bar-attention.png)

Awake for macOS is a sleep-prevention plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Desktop on macOS. It uses the built-in `caffeinate` utility to keep the Mac awake when needed: always, or only while agents and background jobs are running. You can also let the display sleep and lock while keeping the system and tasks running.

**Three highlights: Stay awake · Settings · Menu bar**

- **Stay awake**: always on, only while tasks run (queued messages, background jobs, and a grace period), or after display sleep and lock.
- **Settings**: tune the mode, display-sleep policy, grace period, and menu-bar icon and sweep reminders on the plugin's Settings tab.
- **Menu bar**: the whale shows status at a glance (idle monochrome; running blue sweep; completed-unread solid blue; confirmation gold sweep; colors adapt to light and dark menu bars) and opens tasks, a new chat, mode switch, restart, or quit.

## One-click install (beginner friendly)

Open DeepSeek Harness, copy the prompt below into the chat, and let DeepSeek install and enable the plugin for you:

```text
Please use the DeepSeek Harness plugin manager to install and enable the plugin dsh-awake-for-macos (Awake for macOS). Prefer the npm package dsh-awake-for-macos; if it is unavailable, use this install package: https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz. Confirm that the plugin is enabled and tell me whether a restart is needed; if you need my approval, guide me step by step.
```

If DeepSeek asks you to approve permissions, enable the plugin, or restart the app, follow its prompts.

## Features

- **Three modes**: `Off`, `Always on`, and `Only while tasks run`.
- **Task mode**: keeps the Mac awake while any agent, queued agent message, or background job is active; after everything finishes, the wake lock is released after a grace period (default 60 seconds, configurable 0–300 seconds).
- **Keep running after display sleep and lock** (optional): the display can sleep and lock according to macOS settings while the system stays awake and tasks continue. When off, the display stays awake as well.
- **Top-right sun**: click to toggle between off and the last used mode; click the small caret to open the panel for modes and the display-sleep option. Clicking outside the panel, moving focus away, or pressing `Esc` closes it.
- **Plugin settings page**: `Plugins → Awake for macOS → Settings` shows live status, the mode selector, and the display-sleep switch. The Overview tab on the same page shows this guide.
- **Global actions**: the account menu includes **Reload page** and **Restart app**, available from the conversation, Plugins, Settings, and other pages. Restart asks for confirmation when tasks are still running.
- **Native and lightweight**: only uses the built-in macOS `caffeinate` process bound to the DSH Host lifetime; no system power settings are changed and no root access is needed.
- **Menu-bar icon**: shows the official DSH logo in the macOS menu bar with running and recent tasks, opening a session, a new conversation, reload page, stay-awake modes, restart, and quit. Can be turned off in the plugin's Menu bar settings.
- **UI**: built with official [Radix Themes](https://www.radix-ui.com/themes) components, with dark and light appearance support.

## Screenshots

| Plugin settings page | Global account-menu actions |
| --- | --- |
| ![Plugin settings page](../../assets/screenshot-2.png) | ![Global actions](../../assets/screenshot-3.png) |

## Requirements

- DeepSeek Harness Desktop on macOS
- DSH `^0.4.0-rc.1`
- macOS 13 or later
- macOS only; Linux and Windows never start `caffeinate`

## Installation

### Option 1: Install the Release tarball (recommended)

```sh
dsh plugin add https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz
```

Or open **Plugins → Add plugin** in DeepSeek Harness Desktop and paste the tarball URL.

### Option 2: Install from GitHub

```sh
dsh plugin add github:BlueGene89/dsh-awake-for-macos
```

The built `client.js` is committed, so no build runs during installation.

### Link a local checkout

```sh
dsh plugin --profile desktop add link:/absolute/path/to/dsh-awake-for-macos
```

## Usage

### Top-right sun

- Click the sun to toggle between off and the last used mode.
- Click the caret next to it to open the panel and choose `Off` / `Always` / `Tasks only`, or turn on **Keep running after display sleep and lock**.
- Hover over the sun to see the current status.

### Plugin settings page

Open `Plugins → Awake for macOS → Settings` to see live status and the active `caffeinate` process, switch modes, toggle the display-sleep option, and choose the grace delay in task mode.

### Global actions

Open the account menu at the bottom-left. Between **Settings** and **Send feedback** you will find:

- **Reload page**: reloads only the interface; it does not restart the Host or interrupt running tasks.
- **Restart app**: restarts DeepSeek Harness and its Host; if tasks are still running, a confirmation dialog is shown first.

### Menu bar

The official DSH whale logo appears in the macOS menu bar. Click it to open the menu:

- **Running / Recent tasks**: click a task to switch to its session
- **New conversation**: create and open a blank session
- **Open DeepSeek Harness** and **Reload page**
- **Stay awake**: Off / Always on / Only while tasks run
- **Restart app…** and **Quit DeepSeek Harness…**: asks first while tasks are running

Turn off **Show DSH icon in the menu bar** under `Plugins → Awake for macOS → Settings → Menu bar`.

The menu-bar whale has four states: **idle** is the default monochrome icon (white on a dark menu bar, dark on a light menu bar); **while a task is running** it turns blue (DeepSeek brand blue `#4D6BFE` on light menu bars, lightened to `#7C94FF` on dark menu bars) with a repeating soft sweep; **when a task finishes and waits for you to view it**, it stays solid blue without sweeping; **while waiting for your confirmation or approval** it turns warm gold (`#B45309` on light menu bars, `#FACD68` on dark menu bars) with the same sweep (gold takes priority over blue). The icon returns to monochrome once all tasks have finished and been viewed. High contrast mode strengthens the contrast further. With macOS Reduce Motion enabled, or the sweep turned off under `Plugins → Awake for macOS → Settings → Menu bar → Continuous light-sweep reminder`, the sweep stops; running and completed-unread then both show static blue.

![Menu-bar states: monochrome idle, blue running sweep, solid blue completed-unread, and gold confirmation sweep](../../assets/menu-bar-attention.png)

## Configuration

Plugin settings live in the DSH profile's plugin configuration and take effect immediately:

| Key | Default | Values | Description |
| --- | --- | --- | --- |
| `mode` | `off` | `off` / `always` / `task` | Off / always on / only while tasks run |
| `allowDisplaySleep` | `false` | `true` / `false` | `true` lets the display sleep and lock while the system stays awake; `false` keeps the display awake too |
| `graceSeconds` | `60` | `0`–`300` | Delay before releasing the wake lock after all tasks finish in `task` mode |
| `showInMenuBar` | `true` | `true` / `false` | Show the DSH icon in the macOS menu bar (Desktop only) |
| `attentionAnimation` | `true` | `true` / `false` | Keep playing the blue / gold light sweep while tasks run or await confirmation; completed-unread is always solid blue (when off, running and completed-unread both show solid blue; macOS Reduce Motion always wins) |

## How it works and privacy

- Awakening is done by a fixed-argument `caffeinate` child process tied to the DSH Host process; it exits when DSH quits or the plugin is disabled or removed.
- No system power settings are modified, and no `sudo` or background daemon is required.
- Plugin status and configuration are read/written only through loopback DSH routes; nothing is sent to third parties.
- Restarting reopens the current app locally through `open`.

## Development

Requires Node.js 22+ and npm:

```sh
# install UI dependencies and rebuild client.js
cd ui
npm ci
npm run build

# run the full check suite from the repository root
cd ..
npm run check
```

Repository layout:

- `index.js`, `lib/` — DSH Host logic and macOS app control
- `client.js` — prebuilt browser bundle
- `ui/` — UI source (React + official Radix Themes) and build script
- `test/` — unit tests for the state machine and app control
- `locale/` — localized plugin metadata and description entry points

## License

[MIT](../../LICENSE)
