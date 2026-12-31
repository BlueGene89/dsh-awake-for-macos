# Awake for macOS

[![npm version](https://img.shields.io/npm/v/dsh-awake-for-macos)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![npm downloads](https://img.shields.io/npm/dm/dsh-awake-for-macos?label=npm%20downloads)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![GitHub downloads](https://img.shields.io/github/downloads/BlueGene89/dsh-awake-for-macos/total?label=github%20downloads)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![DSH](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlueGene89%2Fdsh-awake-for-macos%2Fmain%2Fpackage.json&query=%24.engines.dsh&label=DSH&color=blue)](https://github.com/BlueGene89/dsh-awake-for-macos)
[![Release](https://img.shields.io/github/v/release/BlueGene89/dsh-awake-for-macos?label=release)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![License](https://img.shields.io/github/license/BlueGene89/dsh-awake-for-macos?label=license)](https://github.com/BlueGene89/dsh-awake-for-macos/blob/main/LICENSE)


**一个太阳，让 DeepSeek Harness 的任务安心跑完。**

简体中文 | [English](docs/i18n/README.en.md) | [日本語](docs/i18n/README.ja.md) | [Deutsch](docs/i18n/README.de.md) | [Español](docs/i18n/README.es.md) | [Français](docs/i18n/README.fr.md) | [Português](docs/i18n/README.pt.md) | [Русский](docs/i18n/README.ru.md)

![Awake for macOS 菜单栏四态](assets/screenshot-1.png)

Awake for macOS 是给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Desktop（macOS）使用的防休眠插件。它通过系统自带的 `caffeinate`，在需要时让 Mac 保持唤醒：可以一直常开，也可以只在 agent 或后台任务运行时保持唤醒；还可以选择允许屏幕熄灭锁屏后继续运行。

**三大特色：常亮 · 设置 · 菜单栏**

- **常亮**：一直常开、仅任务（含排队消息/后台任务与宽限期），或熄屏锁屏后继续运行。
- **设置**：在插件页的「设置」标签调整模式、熄屏策略、宽限期，以及菜单栏图标和轻扫提醒开关。
- **菜单栏**：鲸鱼状态一目了然（空闲单色、运行蓝色轻扫、完成待查看静态蓝、待确认金色轻扫；颜色随深浅菜单栏自动适配），并可查看/新建对话、切模式、重启或退出。

## 一键安装（新手推荐）

打开 DeepSeek Harness，复制下面这段话发送给它，让 DeepSeek 自动帮你安装并启用：

```text
请使用 DeepSeek Harness 的插件管理器，帮我安装并启用插件 dsh-awake-for-macos（Awake for macOS）。优先从 npm 包 dsh-awake-for-macos 安装；如果找不到，请用这个安装包：https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz 。装好后确认插件已启用，并告诉我是否需要重启；如果需要我确认权限，请一步步提示我。
```

如果 DeepSeek 提示需要确认权限、启用插件或重启应用，按它的提示操作即可。

## 功能

- **三档模式**：`关`、`一直常开`、`仅任务`。
- **仅任务模式**：有运行的 agent、排队中的 agent 消息或后台任务时保持唤醒；全部结束后经过宽限期（默认 60 秒，可配置 0–300 秒）自动释放。
- **熄屏锁屏后继续运行**（可选）：屏幕可以按 macOS 设置熄灭并自动锁屏，系统不会休眠，任务继续运行；不开启时屏幕和系统都会保持唤醒。
- **右上角太阳**：点击切换关 / 上次使用的模式；点击右侧小箭头打开面板，切换模式、设置熄屏锁屏策略。点击面板外、切换焦点或按 `Esc` 会自动收起。
- **插件设置页**：`插件 → Awake for macOS → 设置` 提供实时状态、模式和熄屏锁屏开关；同一页面的「概述」标签可直接查看本说明。
- **全局操作**：账号菜单中提供「刷新页面」与「重启应用」，在对话、插件、设置等任何页面都能直接使用；有运行中任务时，「重启应用」会先确认。
- **原生、轻量**：只调用 macOS 自带的 `caffeinate` 并把生命周期绑定到 DSH Host 进程；不修改系统电源设置，不需要 root。
- **菜单栏图标**：在 macOS 顶部菜单栏显示 DSH 官方 logo；点击可查看正在运行 / 最近任务、打开会话、新建对话、刷新页面、切换保持唤醒模式、重启或退出 DSH。可在插件设置的「菜单栏」中关闭。
- **界面**：使用官方 [Radix Themes](https://www.radix-ui.com/themes) 组件，支持深色 / 浅色外观。

## 界面

| 插件设置页 | 账号菜单中的全局操作 |
| --- | --- |
| ![插件设置页](assets/screenshot-2.png) | ![全局操作](assets/screenshot-3.png) |

## 系统要求

- macOS 桌面版 DeepSeek Harness（DSH）
- DSH `^0.4.0-rc.1`
- macOS 13 或更高版本
- 仅 macOS 生效；Linux / Windows 不会启动 `caffeinate`

## 安装

### 方式一：安装 Release 包（推荐）

```sh
dsh plugin add https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz
```

也可以在 DeepSeek Harness Desktop 中打开「插件 → 添加插件」，粘贴上面的压缩包地址。

### 方式二：从 GitHub 仓库安装

```sh
dsh plugin add github:BlueGene89/dsh-awake-for-macos
```

仓库已包含构建好的 `client.js`，安装时不需要构建。

### 本地开发时链接

```sh
dsh plugin --profile desktop add link:/绝对路径/dsh-awake-for-macos
```

## 使用

### 右上角太阳

- 点击太阳：在「关」与上次使用的模式之间切换。
- 点击太阳右侧的小箭头：打开面板，选择 `关` / `一直` / `仅任务`，或打开「熄屏锁屏后继续运行」。
- 鼠标悬停在太阳上可以看到当前状态。

### 插件设置页

进入 `插件 → Awake for macOS → 设置`，可以查看实时状态与当前 `caffeinate` 进程，切换三档模式、熄屏锁屏开关，以及「仅任务」模式下的延迟释放时间。

### 全局操作

打开左下角账号菜单，在「设置」下方、「意见反馈」上方可以找到：

- **刷新页面**：只重新加载界面，不重启 Host，不打断正在运行的任务。
- **重启应用**：重启 DeepSeek Harness 与 Host；若当前有运行中的任务，会先显示确认框。

### 菜单栏

macOS 顶部菜单栏会出现 DSH 的鲸鱼图标。点击图标打开菜单：

- **正在运行 / 最近任务**：点击任务可切换到对应会话
- **新对话**：新建并打开一个空白会话
- **打开 DeepSeek Harness**、**刷新页面**
- **保持唤醒**：关 / 一直常开 / 仅任务
- **重启应用…**、**退出 DeepSeek Harness…**：有任务运行时先确认

可在 `插件 → Awake for macOS → 设置 → 菜单栏` 中关闭「在菜单栏显示 DSH 图标」。

菜单栏鲸鱼有四种状态：**空闲**时是默认单色（深色菜单栏下呈白色，浅色菜单栏下呈深色）；**有任务执行**时显示蓝色（浅色菜单栏为 DeepSeek 品牌蓝 `#4D6BFE`，深色菜单栏提亮为 `#7C94FF`），并持续轻扫；**任务完成、等待你查看**时保持静态蓝色、不再轻扫；**需要你确认或审批**时显示暖金色（浅色菜单栏加深为 `#B45309`，深色菜单栏为 `#FACD68`），并持续轻扫（优先于蓝色）。全部任务结束并查看完成后恢复默认单色。高对比度模式下颜色会进一步增强对比。系统开启「减弱动态效果」或关闭「持续轻扫提醒」时不再播放轻扫动画，此时运行中与完成待查看都显示静态蓝色。

![菜单栏状态：空闲单色、任务运行蓝色轻扫、完成待查看静态蓝、需要确认金色轻扫](assets/menu-bar-states-zh.png)

## 配置

插件配置保存在 DSH profile 的插件配置中，修改后立即生效：

| 配置项 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- |
| `mode` | `off` | `off` / `always` / `task` | 防休眠模式：关 / 一直常开 / 仅任务 |
| `allowDisplaySleep` | `false` | `true` / `false` | `true` 允许屏幕按系统设置熄灭并锁屏，系统和任务继续运行；`false` 屏幕也保持常亮 |
| `graceSeconds` | `60` | `0`–`300` | 「仅任务」模式下，全部任务结束后等待多久释放唤醒 |
| `showInMenuBar` | `true` | `true` / `false` | 是否在 macOS 菜单栏显示 DSH 图标（仅桌面版） |
| `attentionAnimation` | `true` | `true` / `false` | 任务运行 / 等待确认期间是否持续播放蓝色 / 金色轻扫；完成待查看始终为静态蓝色（关闭后运行中与完成待查看均为静态蓝色；系统减弱动态效果始终优先） |

## 工作原理与隐私

- 唤醒只通过固定参数的 `caffeinate` 子进程完成，并绑定到 DSH Host 进程；退出 DSH、禁用或卸载插件时会自动退出。
- 不修改系统电源设置，不需要 `sudo` 或常驻后台服务。
- 插件状态与配置只通过本机回环地址的 DSH 路由读写；不向第三方发送数据。
- 应用重启由本地 `open` 重新打开当前应用完成。

## 开发

需要 Node.js 22+ 与 npm：

```sh
# 安装界面依赖并重新构建 client.js
cd ui
npm ci
npm run build

# 在仓库根目录运行完整检查
cd ..
npm run check
```

目录说明：

- `index.js`、`lib/`：DSH Host 端逻辑与 macOS 应用控制
- `client.js`：预构建的浏览器端插件
- `ui/`：界面源码（React + 官方 Radix Themes）与构建脚本
- `test/`：状态机与应用控制的单元测试
- `locale/`：多语言插件元信息与说明页入口

## 许可证

[MIT](LICENSE)
