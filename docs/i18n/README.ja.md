# Awake for macOS

[![npm version](https://img.shields.io/npm/v/dsh-awake-for-macos)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![npm downloads](https://img.shields.io/npm/dm/dsh-awake-for-macos?label=npm%20downloads)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![GitHub downloads](https://img.shields.io/github/downloads/BlueGene89/dsh-awake-for-macos/total?label=github%20downloads)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![DSH](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlueGene89%2Fdsh-awake-for-macos%2Fmain%2Fpackage.json&query=%24.engines.dsh&label=DSH&color=blue)](https://github.com/BlueGene89/dsh-awake-for-macos)
[![Release](https://img.shields.io/github/v/release/BlueGene89/dsh-awake-for-macos?label=release)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![License](https://img.shields.io/github/license/BlueGene89/dsh-awake-for-macos?label=license)](https://github.com/BlueGene89/dsh-awake-for-macos/blob/main/LICENSE)


**太陽ひとつで、DeepSeek Harness のタスクを安心して走らせ続ける。**

[简体中文](../../README.md) | [English](README.en.md) | 日本語 | [Deutsch](README.de.md) | [Español](README.es.md) | [Français](README.fr.md) | [Português](README.pt.md) | [Русский](README.ru.md)

![Awake for macOS menu-bar states](../../assets/menu-bar-attention.png)

Awake for macOS は macOS 版 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Desktop 向けのスリープ防止プラグインです。macOS 標準の `caffeinate` を使い、必要なときに Mac を起きたままにします。常時オン、またはエージェントやバックグラウンドジョブの実行中だけにするかを選べ、ディスプレイが消灯・ロックされた後も実行を続けるオプションもあります。

**3 つの特長：常時オン · 設定 · メニューバー**

- **常時オン**：常時オン、タスク実行中のみ（待機メッセージ・バックグラウンドジョブ・猶予時間を含む）、またはディスプレイ消灯・ロック後も継続。
- **設定**：プラグインページの「設定」タブでモード、ディスプレイ消灯ポリシー、猶予時間、メニューバーアイコンとスイープ通知を調整。
- **メニューバー**：クジラが状態をひと目で表示（待機は単色、実行中は青いスイープ、完了確認待ちは静的な青、確認待ちは金色のスイープ。配色は明暗のメニューバーに自動対応）し、タスク確認・新しい会話・モード切替・再起動・終了を実行できます。

## ワンクリックインストール（初心者向け）

DeepSeek Harness を開き、下のプロンプトをコピーしてチャットに送るだけで、DeepSeek がプラグインのインストールと有効化を行います：

```text
DeepSeek Harness のプラグインマネージャーで、プラグイン dsh-awake-for-macos（Awake for macOS）をインストールして有効にしてください。npm パッケージ dsh-awake-for-macos を優先し、見つからない場合はこのインストールパッケージを使ってください：https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz 。インストール後に有効化されていることを確認し、再起動が必要かどうか教えてください。承認が必要な場合は手順を一つずつ案内してください。
```

許可の確認、プラグインの有効化、アプリの再起動を求められた場合は、表示される指示に従ってください。

## 機能

- **3 つのモード**：`オフ`、`常時オン`、`タスク実行中のみ`。
- **タスク実行中のみ**：実行中のエージェント、待機中のエージェントメッセージ、バックグラウンドジョブがある間はスリープを防ぎ、すべて終了したら猶予時間（既定 60 秒、0〜300 秒で設定可能）の後に解除します。
- **ディスプレイ消灯・ロック後も継続**（任意）：macOS の設定に従って画面を消灯・ロックしつつ、システムはスリープさせずタスクを継続します。オフの場合は画面も起きたまま保ちます。
- **右上の太陽**：クリックでオフ／前回のモードを切り替え、右の小さな矢印でパネルを開きます。パネルではモードとディスプレイ設定を切り替えられます。パネル外をクリック、フォーカスを外す、`Esc` を押すと閉じます。
- **プラグイン設定ページ**：`Plugins → Awake for macOS → Settings` にリアルタイム状態、モード選択、ディスプレイのスリープ設定があります。同じページの「概要」タブでこの説明を確認できます。
- **グローバル操作**：アカウントメニューに **Reload page** と **Restart app** があり、会話・プラグイン・設定などどのページからでも使えます。タスクの実行中に再起動すると確認が表示されます。
- **ネイティブで軽量**：macOS 標準の `caffeinate` 子プロセスだけを使い、DSH Host の寿命に紐付けます。システムの電源設定を変更せず、root 権限も不要です。
- **メニューバーアイコン**：macOS のメニューバーに DSH 公式ロゴを表示し、実行中／最近のタスク、セッションを開く、新しい会話、ページ再読み込み、スリープ防止モード、再起動、終了を操作できます。プラグインの「設定」タブで非表示にできます。
- **UI**：公式 [Radix Themes](https://www.radix-ui.com/themes) コンポーネントを採用し、ダーク／ライト表示に対応します。

## スクリーンショット

| プラグイン設定ページ | アカウントメニューのグローバル操作 |
| --- | --- |
| ![プラグイン設定ページ](../../assets/screenshot-2.png) | ![グローバル操作](../../assets/screenshot-3.png) |

## 動作環境

- macOS 版 DeepSeek Harness Desktop
- DSH `^0.4.0-rc.1`
- macOS 13 以降
- macOS のみ有効。Linux や Windows では `caffeinate` は起動しません。

## インストール

### 方法 1：Release パッケージをインストール（推奨）

```sh
dsh plugin add https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz
```

DeepSeek Harness Desktop の「プラグイン → プラグインを追加」から上記の URL を貼り付けてもインストールできます。

### 方法 2：GitHub リポジトリからインストール

```sh
dsh plugin add github:BlueGene89/dsh-awake-for-macos
```

ビルド済みの `client.js` が含まれているため、インストール時のビルドは不要です。

### ローカルのチェックアウトをリンクする

```sh
dsh plugin --profile desktop add link:/absolute/path/to/dsh-awake-for-macos
```

## 使い方

### 右上の太陽

- 太陽をクリック：オフと前回のモードを切り替えます。
- 右の小さな矢印をクリック：パネルを開き、`オフ` / `常時` / `タスクのみ` を選択するか、**ディスプレイ消灯・ロック後も継続**を切り替えます。
- 太陽にカーソルを合わせると現在の状態が表示されます。

### プラグイン設定ページ

`Plugins → Awake for macOS → Settings` を開くと、リアルタイム状態と実行中の `caffeinate` プロセス、3 つのモード、ディスプレイのスリープ設定、タスクモードの猶予時間を確認・変更できます。

### グローバル操作

左下のアカウントメニューを開くと、**Settings** の下、**Send feedback** の上に次の項目があります。

- **Reload page**：画面だけを再読み込みします。Host は再起動せず、実行中のタスクも中断しません。
- **Restart app**：DeepSeek Harness と Host を再起動します。実行中のタスクがある場合は、先に確認ダイアログが表示されます。

### メニューバー

macOS のメニューバーに DSH のクジラのロゴが表示されます。クリックでメニューを開きます。

- **実行中／最近のタスク**：タスクをクリックするとそのセッションに移動します
- **新しい会話**：空のセッションを作成して開きます
- **Open DeepSeek Harness**、**Reload page**
- **スリープ防止**：オフ／常時オン／タスク実行中のみ
- **Restart app…**、**Quit DeepSeek Harness…**：タスク実行中は先に確認します

`Plugins → Awake for macOS → Settings → Menu bar` で「Show DSH icon in the menu bar」をオフにできます。

メニューバーのクジラには 4 つの状態があります：**アイドル**時は既定の単色（暗いメニューバーでは白、明るいメニューバーでは濃色）。**タスク実行中**は青（明るいメニューバーでは DeepSeek ブランドブルー `#4D6BFE`、暗いメニューバーでは `#7C94FF` に明るく調整）になり、優しいスイープを繰り返します。**タスクが完了して確認待ち**のときはスイープせず静的な青のままです。**確認や承認待ち**のときは暖かい金色（明るいメニューバーでは `#B45309`、暗いメニューバーでは `#FACD68`）になり、同じスイープを再生します（金色が優先）。すべてのタスクが終わって確認済みになると単色に戻ります。ハイコントラストモードではさらにコントラストが強まります。macOS の「視差効果を減らす」が有効な場合や `Plugins → Awake for macOS → Settings → Menu bar → Continuous light-sweep reminder` をオフにした場合はスイープが止まり、実行中と完了確認待ちはどちらも静的な青になります。

![メニューバーの状態：アイドルの単色、実行中の青いスイープ、完了確認待ちの静的な青、確認待ちの金色スイープ](../../assets/menu-bar-attention.png)

## 設定

設定は DSH プロファイルのプラグイン設定に保存され、変更はすぐに反映されます。

| キー | 既定値 | 値 | 説明 |
| --- | --- | --- | --- |
| `mode` | `off` | `off` / `always` / `task` | オフ / 常時オン / タスク実行中のみ |
| `allowDisplaySleep` | `false` | `true` / `false` | `true` は画面が消灯・ロックされてもシステムを起きたままにします。`false` は画面も起きたままにします |
| `graceSeconds` | `60` | `0`–`300` | `task` モードで全タスク終了後にスリープ防止を解除するまでの待ち時間（秒） |
| `showInMenuBar` | `true` | `true` / `false` | macOS のメニューバーに DSH アイコンを表示（デスクトップ版のみ） |
| `attentionAnimation` | `true` | `true` / `false` | タスク実行中・確認待ちの間、青／金色の光のスイープを繰り返す（オフでは実行中も完了確認待ちも静的な青。macOS の視差効果を減らすが優先） |

## 仕組みとプライバシー

- スリープ防止は固定引数の `caffeinate` 子プロセスだけで行い、DSH Host プロセスに紐付けます。DSH の終了、プラグインの無効化・削除時に自動で終了します。
- システムの電源設定は変更せず、`sudo` や常駐デーモンも不要です。
- 状態と設定の読み書きはローカルループバックの DSH ルート経由のみで、第三者にデータを送信しません。
- アプリの再起動はローカルの `open` で現在のアプリを開き直すことで行います。

## 開発

Node.js 22+ と npm が必要です。

```sh
# UI の依存関係をインストールして client.js を再ビルド
cd ui
npm ci
npm run build

# リポジトリのルートで全チェックを実行
cd ..
npm run check
```

リポジトリ構成：

- `index.js`、`lib/` — DSH Host 側のロジックと macOS アプリ制御
- `client.js` — ビルド済みブラウザバンドル
- `ui/` — UI ソース（React + 公式 Radix Themes）とビルドスクリプト
- `test/` — 状態機械とアプリ制御のユニットテスト
- `locale/` — 多言語のプラグインメタデータと説明ページの入口

## ライセンス

[MIT](../../LICENSE)
