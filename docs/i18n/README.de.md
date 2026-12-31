# Awake for macOS

[![npm version](https://img.shields.io/npm/v/dsh-awake-for-macos)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![npm downloads](https://img.shields.io/npm/dm/dsh-awake-for-macos?label=npm%20downloads)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![GitHub downloads](https://img.shields.io/github/downloads/BlueGene89/dsh-awake-for-macos/total?label=github%20downloads)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![DSH](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlueGene89%2Fdsh-awake-for-macos%2Fmain%2Fpackage.json&query=%24.engines.dsh&label=DSH&color=blue)](https://github.com/BlueGene89/dsh-awake-for-macos)
[![Release](https://img.shields.io/github/v/release/BlueGene89/dsh-awake-for-macos?label=release)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![License](https://img.shields.io/github/license/BlueGene89/dsh-awake-for-macos?label=license)](https://github.com/BlueGene89/dsh-awake-for-macos/blob/main/LICENSE)


**Eine Sonne, damit DeepSeek-Harness-Aufgaben in Ruhe zu Ende laufen.**

[简体中文](../../README.md) | [English](README.en.md) | [日本語](README.ja.md) | Deutsch | [Español](README.es.md) | [Français](README.fr.md) | [Português](README.pt.md) | [Русский](README.ru.md)

![Awake for macOS menu-bar states](../../assets/menu-bar-attention.png)

Awake for macOS ist ein Schlafschutz-Plugin für [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Desktop unter macOS. Es nutzt das integrierte Dienstprogramm `caffeinate`, um den Mac bei Bedarf wach zu halten: immer oder nur während Agenten und Hintergrundaufgaben laufen. Optional dürfen Display und Bildschirmsperre wie gewohnt einschalten, während System und Aufgaben weiterlaufen.

**Drei Highlights: Wach halten · Einstellungen · Menüleiste**

- **Wach halten**: immer aktiv, nur während Aufgaben laufen (inkl. Warteschlangen, Hintergrundjobs und Karenzzeit) oder nach Display-Schlaf und Sperre.
- **Einstellungen**: Modus, Display-Schlaf-Verhalten, Karenzzeit sowie Menüleisten-Symbol und Sweep-Erinnerungen im Tab „Einstellungen“ der Plugin-Seite steuern.
- **Menüleiste**: Der Wal zeigt den Status auf einen Blick (Leerlauf einfarbig, Lauf blau mit Sweep, erledigt/ungesehen statisch blau, Bestätigung gold mit Sweep; Farben passen sich an helle und dunkle Menüleisten an) und öffnet Aufgaben, neuen Chat, Moduswechsel, Neustart oder Beenden.

## Ein-Klick-Installation (für Einsteiger)

Öffne DeepSeek Harness, kopiere die folgende Nachricht in den Chat und lass DeepSeek das Plugin installieren und aktivieren:

```text
Bitte installiere und aktiviere das Plugin dsh-awake-for-macos (Awake for macOS) über den DeepSeek-Harness-Plugin-Manager. Bevorzuge das npm-Paket dsh-awake-for-macos; falls es nicht verfügbar ist, nutze dieses Installationspaket: https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz. Bestätige danach, dass es aktiviert ist, und sag mir, ob ein Neustart nötig ist; wenn ich etwas bestätigen muss, führe mich Schritt für Schritt.
```

Wenn DeepSeek dich bittet, Berechtigungen zu bestätigen, das Plugin zu aktivieren oder die App neu zu starten, folge einfach den Hinweisen.

## Funktionen

- **Drei Modi**: `Aus`, `Immer aktiv` und `Nur bei Aufgaben`.
- **Aufgabenmodus**: hält den Mac wach, solange Agenten, wartende Agentennachrichten oder Hintergrundaufgaben aktiv sind; nach dem Ende aller Aufgaben wird die Sperre nach einer Wartezeit (Standard 60 Sekunden, einstellbar 0–300 Sekunden) freigegeben.
- **Nach Display-Schlaf und Sperre weiterlaufen** (optional): Das Display kann gemäß den macOS-Einstellungen schlafen und sich sperren, während das System wach bleibt und Aufgaben weiterlaufen. Ist die Option aus, bleibt auch das Display wach.
- **Sonne oben rechts**: Klick schaltet zwischen Aus und dem zuletzt verwendeten Modus um; der kleine Pfeil öffnet das Bedienfeld für Modi und die Display-Option. Klick außerhalb des Bedienfelds, Fokuswechsel oder `Esc` schließt es.
- **Plugin-Einstellungen**: `Plugins → Awake for macOS → Settings` zeigt Live-Status, Modusauswahl und Display-Schalter. Der Tab „Übersicht“ auf derselben Seite zeigt diese Anleitung.
- **Globale Aktionen**: Das Kontomenü enthält **Reload page** (Seite neu laden) und **Restart app** (App neu starten) – verfügbar im Chat, unter Plugins, in den Einstellungen und auf anderen Seiten. Bei laufenden Aufgaben fragt der Neustart vorher nach.
- **Nativ und leichtgewichtig**: verwendet nur den macOS-eigenen `caffeinate`-Prozess, gebunden an die Laufzeit des DSH-Hosts; Systemeinstellungen für die Energieverwaltung werden nicht verändert, root-Rechte sind nicht nötig.
- **Menüleisten-Symbol**: zeigt das offizielle DSH-Logo in der macOS-Menüleiste mit laufenden und letzten Aufgaben, Öffnen einer Sitzung, neuem Gespräch, Seite neu laden, Schlafschutz-Modi, Neustart und Beenden. Kann in den Menüleisten-Einstellungen des Plugins ausgeschaltet werden.
- **Oberfläche**: basiert auf offiziellen [Radix Themes](https://www.radix-ui.com/themes)-Komponenten mit dunkler und heller Darstellung.

## Screenshots

| Plugin-Einstellungen | Globale Aktionen im Kontomenü |
| --- | --- |
| ![Plugin-Einstellungen](../../assets/screenshot-2.png) | ![Globale Aktionen](../../assets/screenshot-3.png) |

## Voraussetzungen

- DeepSeek Harness Desktop unter macOS
- DSH `^0.4.0-rc.1`
- macOS 13 oder neuer
- Nur unter macOS wirksam; Linux und Windows starten kein `caffeinate`

## Installation

### Variante 1: Release-Paket installieren (empfohlen)

```sh
dsh plugin add https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz
```

Alternativ in DeepSeek Harness Desktop unter **Plugins → Add plugin** die obige Paket-URL einfügen.

### Variante 2: Aus dem GitHub-Repository installieren

```sh
dsh plugin add github:BlueGene89/dsh-awake-for-macos
```

Das fertige `client.js` ist enthalten; bei der Installation wird nichts gebaut.

### Lokalen Checkout verknüpfen

```sh
dsh plugin --profile desktop add link:/absoluter/pfad/dsh-awake-for-macos
```

## Verwendung

### Sonne oben rechts

- Klick auf die Sonne: schaltet zwischen Aus und dem zuletzt verwendeten Modus um.
- Klick auf den kleinen Pfeil: öffnet das Bedienfeld für `Aus` / `Immer` / `Nur Aufgaben` sowie **Nach Display-Schlaf und Sperre weiterlaufen**.
- Beim Überfahren der Sonne wird der aktuelle Status angezeigt.

### Plugin-Einstellungen

Unter `Plugins → Awake for macOS → Settings` findest du Live-Status, den aktiven `caffeinate`-Prozess, die drei Modi, den Display-Schalter und die Wartezeit im Aufgabenmodus.

### Globale Aktionen

Öffne das Kontomenü unten links. Zwischen **Settings** und **Send feedback** stehen:

- **Reload page**: lädt nur die Oberfläche neu; Host und laufende Aufgaben werden nicht unterbrochen.
- **Restart app**: startet DeepSeek Harness und den Host neu; bei laufenden Aufgaben wird zuerst ein Bestätigungsdialog angezeigt.

### Menüleiste

Das offizielle DSH-Wal-Logo erscheint in der macOS-Menüleiste. Ein Klick öffnet das Menü:

- **Laufende / Letzte Aufgaben**: Klick öffnet die zugehörige Sitzung
- **Neues Gespräch**: leere Sitzung erstellen und öffnen
- **Open DeepSeek Harness** und **Reload page**
- **Schlafschutz**: Aus / Immer aktiv / Nur bei Aufgaben
- **Restart app…** und **Quit DeepSeek Harness…**: bei laufenden Aufgaben wird vorher gefragt

Unter `Plugins → Awake for macOS → Settings → Menu bar` lässt sich **Show DSH icon in the menu bar** ausschalten.

Der Wal in der Menüleiste kennt vier Zustände: **Leerlauf** ist das einfarbige Standardsymbol (hell auf dunkler, dunkel auf heller Menüleiste); **während eine Aufgabe läuft** wird er blau (DeepSeek-Blau `#4D6BFE` auf heller, aufgehellt zu `#7C94FF` auf dunkler Menüleiste) mit wiederholtem, weichem Licht-Sweep; **wenn eine Aufgabe fertig ist und auf Ihre Ansicht wartet**, bleibt er statisch blau ohne Sweep; **während auf Ihre Bestätigung oder Freigabe gewartet wird**, wird er warmgold (`#B45309` auf heller, `#FACD68` auf dunkler Menüleiste) mit demselben Sweep (Gold hat Vorrang vor Blau). Nach Ende und Ansicht aller Aufgaben wird der Wal wieder einfarbig. Der Hoher-Kontrast-Modus verstärkt die Kontraste zusätzlich. Bei „Bewegung reduzieren“ oder ausgeschaltetem `Plugins → Awake for macOS → Settings → Menu bar → Continuous light-sweep reminder` entfällt der Sweep; laufende und erledigte/ungesehene Aufgaben erscheinen dann beide statisch blau.

![Menüleisten-Zustände: einfarbiger Leerlauf, blauer Lauf-Sweep, statisches Blau für erledigte Aufgaben, goldener Bestätigungs-Sweep](../../assets/menu-bar-attention.png)

## Konfiguration

Die Einstellungen liegen in der Plugin-Konfiguration des DSH-Profils und wirken sofort.

| Schlüssel | Standard | Werte | Beschreibung |
| --- | --- | --- | --- |
| `mode` | `off` | `off` / `always` / `task` | Aus / immer aktiv / nur bei Aufgaben |
| `allowDisplaySleep` | `false` | `true` / `false` | `true`: Display darf schlafen und sperren, System bleibt wach; `false`: Display bleibt ebenfalls wach |
| `graceSeconds` | `60` | `0`–`300` | Wartezeit nach Ende aller Aufgaben im Modus `task`, bevor die Wachsperre freigegeben wird |
| `showInMenuBar` | `true` | `true` / `false` | DSH-Symbol in der macOS-Menüleiste anzeigen (nur Desktop) |
| `attentionAnimation` | `true` | `true` / `false` | Blauer / goldener Licht-Sweep bei laufenden Aufgaben bzw. offener Bestätigung (aus = laufende und erledigte/ungesehene Aufgaben beide statisch blau; macOS „Bewegung reduzieren“ hat Vorrang) |

## Funktionsweise und Datenschutz

- Die Wachhaltung erfolgt ausschließlich über einen `caffeinate`-Kindprozess mit festen Argumenten, gebunden an den DSH-Host-Prozess; er endet mit DSH oder beim Deaktivieren/Entfernen des Plugins.
- Systemeinstellungen für die Energieverwaltung werden nicht verändert; weder `sudo` noch ein Hintergrunddienst wird benötigt.
- Status und Einstellungen werden nur über lokale DSH-Routen auf der Loopback-Schnittstelle gelesen und geschrieben; an Dritte werden keine Daten gesendet.
- Der App-Neustart öffnet die aktuelle App lokal über `open`.

## Entwicklung

Erfordert Node.js 22+ und npm:

```sh
# UI-Abhängigkeiten installieren und client.js neu bauen
cd ui
npm ci
npm run build

# vollständige Prüfung im Repository-Stamm ausführen
cd ..
npm run check
```

Verzeichnisstruktur:

- `index.js`, `lib/` — DSH-Host-Logik und macOS-App-Steuerung
- `client.js` — vorgefertigtes Browser-Bundle
- `ui/` — UI-Quellcode (React + offizielle Radix Themes) und Build-Skript
- `test/` — Unit-Tests für Zustandsautomat und App-Steuerung
- `locale/` — mehrsprachige Plugin-Metadaten und Einstieg in die Beschreibungsseiten

## Lizenz

[MIT](../../LICENSE)
