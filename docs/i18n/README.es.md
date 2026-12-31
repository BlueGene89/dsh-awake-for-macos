# Awake for macOS

[![npm version](https://img.shields.io/npm/v/dsh-awake-for-macos)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![npm downloads](https://img.shields.io/npm/dm/dsh-awake-for-macos?label=npm%20downloads)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![GitHub downloads](https://img.shields.io/github/downloads/BlueGene89/dsh-awake-for-macos/total?label=github%20downloads)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![DSH](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlueGene89%2Fdsh-awake-for-macos%2Fmain%2Fpackage.json&query=%24.engines.dsh&label=DSH&color=blue)](https://github.com/BlueGene89/dsh-awake-for-macos)
[![Release](https://img.shields.io/github/v/release/BlueGene89/dsh-awake-for-macos?label=release)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![License](https://img.shields.io/github/license/BlueGene89/dsh-awake-for-macos?label=license)](https://github.com/BlueGene89/dsh-awake-for-macos/blob/main/LICENSE)


**Un sol para que las tareas de DeepSeek Harness sigan funcionando mientras te alejas.**

[简体中文](../../README.md) | [English](README.en.md) | [日本語](README.ja.md) | [Deutsch](README.de.md) | Español | [Français](README.fr.md) | [Português](README.pt.md) | [Русский](README.ru.md)

![Awake for macOS menu-bar states](../../assets/menu-bar-attention.png)

Awake for macOS es un plugin para evitar la suspensión en [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Desktop para macOS. Usa la utilidad integrada `caffeinate` para mantener el Mac despierto cuando hace falta: siempre o solo mientras se ejecutan agentes y trabajos en segundo plano. También puedes permitir que la pantalla se apague y se bloquee mientras el sistema y las tareas siguen activos.

**Tres destacados: Mantener despierto · Ajustes · Barra de menús**

- **Mantener despierto**: siempre activo, solo mientras hay tareas (con mensajes en cola, trabajos en segundo plano y plazo de gracia) o tras apagarse y bloquearse la pantalla.
- **Ajustes**: configura el modo, la política de pantalla, el plazo y el icono/avisos de la barra de menús en la pestaña **Settings** de la página del plugin.
- **Barra de menús**: la ballena muestra el estado de un vistazo (inactiva monocroma; en ejecución, azul con barrido; terminada sin ver, azul sólido; esperando confirmación, oro con barrido; los colores se adaptan a barras claras y oscuras) y abre tareas, nuevo chat, cambio de modo, reiniciar o salir.

## Instalación en un clic (para principiantes)

Abre DeepSeek Harness, copia el mensaje de abajo en el chat y deja que DeepSeek instale y active el plugin por ti:

```text
Usa el gestor de plugins de DeepSeek Harness para instalar y activar el plugin dsh-awake-for-macos (Awake for macOS). Prefiere el paquete npm dsh-awake-for-macos; si no está disponible, usa este paquete de instalación: https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz. Confirma que quedó activado y dime si hace falta reiniciar; si necesitas mi aprobación, guíame paso a paso.
```

Si DeepSeek te pide confirmar permisos, activar el plugin o reiniciar la aplicación, sigue sus indicaciones.

## Funciones

- **Tres modos**: `Desactivado`, `Siempre activo` y `Solo con tareas`.
- **Modo de tareas**: mantiene el Mac despierto mientras haya agentes, mensajes de agente en cola o trabajos en segundo plano activos; al terminar todo, libera el bloqueo tras un margen de gracia (60 segundos por defecto, configurable entre 0 y 300 segundos).
- **Seguir tras el apagado y bloqueo de pantalla** (opcional): la pantalla puede apagarse y bloquearse según los ajustes de macOS, mientras el sistema sigue despierto y las tareas continúan. Si está desactivado, la pantalla también permanece encendida.
- **Sol arriba a la derecha**: un clic alterna entre desactivado y el último modo usado; la pequeña flecha abre el panel para elegir modo y la opción de pantalla. Al hacer clic fuera del panel, cambiar el foco o pulsar `Esc`, se cierra.
- **Ajustes del plugin**: `Plugins → Awake for macOS → Settings` muestra el estado en vivo, el selector de modo y el interruptor de pantalla. La pestaña «Overview» de la misma página muestra esta guía.
- **Acciones globales**: el menú de la cuenta incluye **Reload page** (recargar página) y **Restart app** (reiniciar aplicación), disponibles en conversaciones, Plugins, Ajustes y otras páginas. Al reiniciar con tareas activas, primero pide confirmación.
- **Nativo y ligero**: solo usa el proceso `caffeinate` integrado en macOS, vinculado a la vida del Host de DSH; no modifica los ajustes de energía del sistema ni necesita root.
- **Icono en la barra de menús**: muestra el logotipo oficial de DSH en la barra de menús de macOS con tareas en ejecución y recientes, abrir una sesión, nueva conversación, recargar página, modos para evitar la suspensión, reiniciar y salir. Se puede desactivar en los ajustes de barra de menús del plugin.
- **Interfaz**: componentes oficiales de [Radix Themes](https://www.radix-ui.com/themes), con apariencia clara y oscura.

## Capturas

| Ajustes del plugin | Acciones globales del menú de cuenta |
| --- | --- |
| ![Ajustes del plugin](../../assets/screenshot-2.png) | ![Acciones globales](../../assets/screenshot-3.png) |

## Requisitos

- DeepSeek Harness Desktop en macOS
- DSH `^0.4.0-rc.1`
- macOS 13 o posterior
- Solo funciona en macOS; Linux y Windows no inician `caffeinate`

## Instalación

### Opción 1: instalar el paquete de Release (recomendado)

```sh
dsh plugin add https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz
```

También puedes abrir **Plugins → Add plugin** en DeepSeek Harness Desktop y pegar la URL del paquete.

### Opción 2: instalar desde GitHub

```sh
dsh plugin add github:BlueGene89/dsh-awake-for-macos
```

El archivo `client.js` ya está compilado e incluido, por lo que la instalación no requiere compilar nada.

### Enlazar un checkout local

```sh
dsh plugin --profile desktop add link:/ruta/absoluta/dsh-awake-for-macos
```

## Uso

### Sol arriba a la derecha

- Clic en el sol: alterna entre desactivado y el último modo usado.
- Clic en la flecha: abre el panel para elegir `Desactivado` / `Siempre` / `Solo tareas` o activar **Seguir tras el apagado y bloqueo de pantalla**.
- Al pasar el cursor por el sol se muestra el estado actual.

### Ajustes del plugin

Abre `Plugins → Awake for macOS → Settings` para ver el estado en vivo y el proceso `caffeinate` activo, cambiar de modo, activar o desactivar el apagado de pantalla y elegir el margen de gracia en el modo de tareas.

### Acciones globales

Abre el menú de la cuenta abajo a la izquierda. Entre **Settings** y **Send feedback** encontrarás:

- **Reload page**: solo recarga la interfaz; no reinicia el Host ni interrumpe las tareas activas.
- **Restart app**: reinicia DeepSeek Harness y el Host; si hay tareas activas, muestra antes un diálogo de confirmación.

### Barra de menús

El logotipo oficial de la ballena de DSH aparece en la barra de menús de macOS. Haz clic para abrir el menú:

- **Tareas en ejecución / recientes**: haz clic en una tarea para abrir su sesión
- **Nueva conversación**: crea y abre una sesión vacía
- **Open DeepSeek Harness** y **Reload page**
- **Evitar suspensión**: Desactivado / Siempre / Solo con tareas
- **Restart app…** y **Quit DeepSeek Harness…**: pide confirmación si hay tareas activas

Desactiva **Show DSH icon in the menu bar** en `Plugins → Awake for macOS → Settings → Menu bar`.

La ballena de la barra de menús tiene cuatro estados: **inactiva** usa el icono monocromo predeterminado (blanco sobre barra oscura, oscuro sobre barra clara); **con una tarea en ejecución** se vuelve azul (azul de marca DeepSeek `#4D6BFE` en barras claras, aclarado a `#7C94FF` en barras oscuras) con un barrido de luz suave repetido; **cuando una tarea termina y espera que la veas**, permanece azul sólido sin barrido; **mientras espera tu confirmación o aprobación** se vuelve oro cálido (`#B45309` en barras claras, `#FACD68` en barras oscuras) con el mismo barrido (el oro tiene prioridad sobre el azul). Vuelve al monocromo cuando todas las tareas terminan y se han visto. El modo de alto contraste refuerza aún más el contraste. Con «Reducir movimiento» activado en macOS o el barrido desactivado en `Plugins → Awake for macOS → Settings → Menu bar → Continuous light-sweep reminder`, el barrido se detiene; en ejecución y terminada sin ver se muestra entonces azul estático en ambos casos.

![Estados de la barra de menús: inactiva monocroma, barrido azul en ejecución, azul sólido al terminar pendiente de ver y barrido dorado de atención](../../assets/menu-bar-attention.png)

## Configuración

Los ajustes se guardan en la configuración de plugins del perfil de DSH y tienen efecto inmediato.

| Clave | Valor por defecto | Valores | Descripción |
| --- | --- | --- | --- |
| `mode` | `off` | `off` / `always` / `task` | Desactivado / siempre activo / solo con tareas |
| `allowDisplaySleep` | `false` | `true` / `false` | `true`: la pantalla puede apagarse y bloquearse mientras el sistema sigue despierto; `false`: la pantalla también permanece despierta |
| `graceSeconds` | `60` | `0`–`300` | Margen de espera antes de liberar el bloqueo cuando terminan todas las tareas en modo `task` |
| `showInMenuBar` | `true` | `true` / `false` | Mostrar el icono de DSH en la barra de menús de macOS (solo escritorio) |
| `attentionAnimation` | `true` | `true` / `false` | Repetir el barrido azul / dorado mientras hay tareas en ejecución o se espera confirmación (desactivado = en ejecución y terminada sin ver ambas en azul sólido; «Reducir movimiento» de macOS manda) |

## Funcionamiento y privacidad

- El bloqueo de suspensión se realiza solo con un proceso hijo `caffeinate` de argumentos fijos, vinculado al proceso Host de DSH; termina al salir de DSH o al desactivar o quitar el plugin.
- No se modifican los ajustes de energía del sistema y no se necesita `sudo` ni ningún servicio en segundo plano.
- El estado y la configuración solo se leen y escriben a través de rutas locales de DSH en loopback; no se envían datos a terceros.
- El reinicio de la aplicación vuelve a abrir la app actual localmente mediante `open`.

## Desarrollo

Requiere Node.js 22+ y npm:

```sh
# instalar dependencias de la interfaz y reconstruir client.js
cd ui
npm ci
npm run build

# ejecutar las comprobaciones completas desde la raíz
cd ..
npm run check
```

Estructura del repositorio:

- `index.js`, `lib/` — lógica del Host de DSH y control de la app de macOS
- `client.js` — paquete precompilado del navegador
- `ui/` — código de la interfaz (React + Radix Themes oficial) y script de compilación
- `test/` — pruebas unitarias de la máquina de estados y el control de la app
- `locale/` — metadatos multilingües y puntos de entrada de las páginas de descripción

## Licencia

[MIT](../../LICENSE)
