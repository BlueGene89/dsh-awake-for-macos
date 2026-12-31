# Awake for macOS

[![npm version](https://img.shields.io/npm/v/dsh-awake-for-macos)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![npm downloads](https://img.shields.io/npm/dm/dsh-awake-for-macos?label=npm%20downloads)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![GitHub downloads](https://img.shields.io/github/downloads/BlueGene89/dsh-awake-for-macos/total?label=github%20downloads)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![DSH](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlueGene89%2Fdsh-awake-for-macos%2Fmain%2Fpackage.json&query=%24.engines.dsh&label=DSH&color=blue)](https://github.com/BlueGene89/dsh-awake-for-macos)
[![Release](https://img.shields.io/github/v/release/BlueGene89/dsh-awake-for-macos?label=release)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![License](https://img.shields.io/github/license/BlueGene89/dsh-awake-for-macos?label=license)](https://github.com/BlueGene89/dsh-awake-for-macos/blob/main/LICENSE)


**Um sol para que as tarefas do DeepSeek Harness continuem até o fim enquanto você se afasta.**

[简体中文](../../README.md) | [English](README.en.md) | [日本語](README.ja.md) | [Deutsch](README.de.md) | [Español](README.es.md) | [Français](README.fr.md) | Português | [Русский](README.ru.md)

![Awake for macOS menu-bar states](../../assets/menu-bar-attention.png)

Awake for macOS é um plugin para evitar a suspensão no [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Desktop no macOS. Ele usa o utilitário nativo `caffeinate` para manter o Mac acordado quando necessário: sempre ou apenas enquanto agentes e tarefas em segundo plano estiverem em execução. Também é possível permitir que a tela apague e bloqueie enquanto o sistema e as tarefas continuam ativos.

**Três destaques: Manter acordado · Configurações · Barra de menus**

- **Manter acordado**: sempre ativo, apenas durante tarefas (mensagens na fila, trabalhos em segundo plano e carência) ou após a tela apagar e bloquear.
- **Configurações**: ajuste o modo, a política de tela, a carência, o ícone e os avisos da barra de menus na aba **Settings** da página do plugin.
- **Barra de menus**: a baleia mostra o estado de relance (ociosa monocromática; em execução, azul com passada; concluída não vista, azul sólido; aguardando confirmação, dourado com passada; as cores se adaptam a barras claras e escuras) e abre tarefas, nova conversa, troca de modo, reiniciar ou encerrar.

## Instalação com um clique (para iniciantes)

Abra o DeepSeek Harness, copie a mensagem abaixo no chat e deixe o DeepSeek instalar e ativar o plugin para você:

```text
Use o gerenciador de plugins do DeepSeek Harness para instalar e ativar o plugin dsh-awake-for-macos (Awake for macOS). Prefira o pacote npm dsh-awake-for-macos; se não estiver disponível, use este pacote de instalação: https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz. Confirme que ele ficou ativo e diga se é necessário reiniciar; se precisar da minha aprovação, oriente-me passo a passo.
```

Se o DeepSeek pedir para confirmar permissões, ativar o plugin ou reiniciar o aplicativo, siga as instruções na tela.

## Recursos

- **Três modos**: `Desligado`, `Sempre ativo` e `Apenas com tarefas`.
- **Modo de tarefas**: mantém o Mac acordado enquanto houver agentes, mensagens de agente na fila ou tarefas em segundo plano ativos; quando tudo termina, libera o bloqueio após um período de carência (padrão de 60 segundos, configurável entre 0 e 300 segundos).
- **Continuar após a tela apagar e bloquear** (opcional): a tela pode apagar e bloquear conforme as configurações do macOS enquanto o sistema permanece acordado e as tarefas continuam. Se desativado, a tela também fica acesa.
- **Sol no canto superior direito**: clique para alternar entre desligado e o último modo usado; a pequena seta abre o painel para escolher o modo e a opção de tela. Clicar fora do painel, mudar o foco ou pressionar `Esc` fecha o painel.
- **Configurações do plugin**: `Plugins → Awake for macOS → Settings` mostra o status em tempo real, o seletor de modo e o interruptor da tela; a aba «Overview» na mesma página mostra este guia.
- **Ações globais**: o menu da conta inclui **Reload page** (recarregar página) e **Restart app** (reiniciar aplicativo), disponíveis em conversas, Plugins, Configurações e outras páginas. Com tarefas em execução, o reinício pede confirmação antes.
- **Nativo e leve**: usa apenas o processo `caffeinate` do macOS, vinculado ao tempo de vida do Host do DSH; não altera as configurações de energia do sistema e não exige root.
- **Ícone na barra de menus**: mostra o logotipo oficial do DSH na barra de menus do macOS com tarefas em execução e recentes, abrir uma sessão, nova conversa, recarregar página, modos de evitar suspensão, reiniciar e sair. Pode ser desativado nas configurações da barra de menus do plugin.
- **Interface**: componentes oficiais do [Radix Themes](https://www.radix-ui.com/themes), com aparência clara e escura.

## Capturas de tela

| Configurações do plugin | Ações globais no menu da conta |
| --- | --- |
| ![Configurações do plugin](../../assets/screenshot-2.png) | ![Ações globais](../../assets/screenshot-3.png) |

## Requisitos

- DeepSeek Harness Desktop no macOS
- DSH `^0.4.0-rc.1`
- macOS 13 ou posterior
- Apenas macOS; Linux e Windows não iniciam o `caffeinate`

## Instalação

### Opção 1: instalar o pacote da Release (recomendado)

```sh
dsh plugin add https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz
```

Também é possível abrir **Plugins → Add plugin** no DeepSeek Harness Desktop e colar a URL do pacote.

### Opção 2: instalar pelo GitHub

```sh
dsh plugin add github:BlueGene89/dsh-awake-for-macos
```

O `client.js` já compilado está incluído, então não há etapa de compilação na instalação.

### Vincular um checkout local

```sh
dsh plugin --profile desktop add link:/caminho/absoluto/dsh-awake-for-macos
```

## Uso

### Sol no canto superior direito

- Clique no sol: alterna entre desligado e o último modo usado.
- Clique na seta ao lado: abre o painel para escolher `Desligado` / `Sempre` / `Apenas tarefas` ou ativar **Continuar após a tela apagar e bloquear**.
- Passe o mouse sobre o sol para ver o status atual.

### Configurações do plugin

Abra `Plugins → Awake for macOS → Settings` para ver o status em tempo real e o processo `caffeinate` ativo, trocar de modo, ativar ou não o desligamento da tela e escolher a espera no modo de tarefas.

### Ações globais

Abra o menu da conta no canto inferior esquerdo. Entre **Settings** e **Send feedback**, você encontra:

- **Reload page**: recarrega apenas a interface; não reinicia o Host nem interrompe tarefas em execução.
- **Restart app**: reinicia o DeepSeek Harness e o Host; se houver tarefas em execução, mostra antes uma caixa de confirmação.

### Barra de menus

O logotipo oficial do DSH (baleia) aparece na barra de menus do macOS. Clique para abrir o menu:

- **Tarefas em execução / recentes**: clique em uma tarefa para abrir a sessão
- **Nova conversa**: cria e abre uma sessão em branco
- **Open DeepSeek Harness** e **Reload page**
- **Evitar suspensão**: Desligado / Sempre ativo / Apenas com tarefas
- **Restart app…** e **Quit DeepSeek Harness…**: pergunta antes se houver tarefas em execução

Desative **Show DSH icon in the menu bar** em `Plugins → Awake for macOS → Settings → Menu bar`.

A baleia da barra de menus tem quatro estados: **ociosa** usa o ícone monocromático padrão (branco em barra escura, escuro em barra clara); **enquanto uma tarefa está em execução** fica azul (azul da marca DeepSeek `#4D6BFE` em barras claras, clareado para `#7C94FF` em barras escuras) com passadas de luz suaves repetidas; **quando uma tarefa termina e aguarda sua visualização**, permanece azul sólido sem passada; **enquanto espera sua confirmação ou aprovação** fica dourada quente (`#B45309` em barras claras, `#FACD68` em barras escuras) com a mesma passada (o dourado tem prioridade sobre o azul). Volta ao monocromático quando todas as tarefas terminam e são visualizadas. O modo de alto contraste reforça ainda mais o contraste. Com «Reduzir movimento» ativado no macOS ou a passada desativada em `Plugins → Awake for macOS → Settings → Menu bar → Continuous light-sweep reminder`, a passada para; em execução e concluída não vista ficam então ambas em azul estático.

![Estados da barra de menus: ociosa monocromática, passada azul em execução, azul sólido concluído aguardando visualização e passada dourada de atenção](../../assets/menu-bar-attention.png)

## Configuração

As configurações ficam na configuração de plugins do perfil do DSH e passam a valer imediatamente.

| Chave | Padrão | Valores | Descrição |
| --- | --- | --- | --- |
| `mode` | `off` | `off` / `always` / `task` | Desligado / sempre ativo / apenas com tarefas |
| `allowDisplaySleep` | `false` | `true` / `false` | `true`: a tela pode apagar e bloquear enquanto o sistema permanece acordado; `false`: a tela também permanece acesa |
| `graceSeconds` | `60` | `0`–`300` | Espera antes de liberar o bloqueio após o fim de todas as tarefas no modo `task` |
| `showInMenuBar` | `true` | `true` / `false` | Mostrar o ícone do DSH na barra de menus do macOS (somente desktop) |
| `attentionAnimation` | `true` | `true` / `false` | Repetir a passada azul / dourada durante a execução ou espera de confirmação (desligado = em execução e concluída não vista ambas em azul estático; «Reduzir movimento» do macOS tem prioridade) |

## Como funciona e privacidade

- A prevenção de suspensão é feita apenas por um processo filho `caffeinate` com argumentos fixos, vinculado ao processo Host do DSH; ele encerra quando o DSH fecha ou o plugin é desativado ou removido.
- Nenhuma configuração de energia do sistema é alterada; não é preciso `sudo` nem serviço em segundo plano.
- Status e configuração são lidos e gravados apenas pelas rotas locais do DSH em loopback; nada é enviado a terceiros.
- O reinício do aplicativo reabre o app atual localmente com `open`.

## Desenvolvimento

Requer Node.js 22+ e npm:

```sh
# instalar dependências da interface e recompilar client.js
cd ui
npm ci
npm run build

# executar a verificação completa a partir da raiz do repositório
cd ..
npm run check
```

Estrutura do repositório:

- `index.js`, `lib/` — lógica do Host do DSH e controle do app no macOS
- `client.js` — pacote de navegador pré-compilado
- `ui/` — código da interface (React + Radix Themes oficial) e script de build
- `test/` — testes unitários da máquina de estados e do controle do app
- `locale/` — metadados multilíngues e entradas das páginas de descrição

## Licença

[MIT](../../LICENSE)
