# Awake for macOS

[![npm version](https://img.shields.io/npm/v/dsh-awake-for-macos)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![npm downloads](https://img.shields.io/npm/dm/dsh-awake-for-macos?label=npm%20downloads)](https://www.npmjs.com/package/dsh-awake-for-macos)
[![GitHub downloads](https://img.shields.io/github/downloads/BlueGene89/dsh-awake-for-macos/total?label=github%20downloads)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![DSH](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FBlueGene89%2Fdsh-awake-for-macos%2Fmain%2Fpackage.json&query=%24.engines.dsh&label=DSH&color=blue)](https://github.com/BlueGene89/dsh-awake-for-macos)
[![Release](https://img.shields.io/github/v/release/BlueGene89/dsh-awake-for-macos?label=release)](https://github.com/BlueGene89/dsh-awake-for-macos/releases)
[![License](https://img.shields.io/github/license/BlueGene89/dsh-awake-for-macos?label=license)](https://github.com/BlueGene89/dsh-awake-for-macos/blob/main/LICENSE)


**Un soleil pour que les tâches de DeepSeek Harness aillent au bout sans s’interrompre.**

[简体中文](../../README.md) | [English](README.en.md) | [日本語](README.ja.md) | [Deutsch](README.de.md) | [Español](README.es.md) | Français | [Português](README.pt.md) | [Русский](README.ru.md)

![Awake for macOS menu-bar states](../../assets/menu-bar-attention.png)

Awake for macOS est un plugin anti-veille pour [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Desktop sur macOS. Il utilise l’utilitaire intégré `caffeinate` pour garder le Mac éveillé au besoin : toujours, ou seulement pendant l’exécution d’agents et de tâches en arrière-plan. Vous pouvez aussi autoriser l’extinction et le verrouillage de l’écran tout en laissant le système et les tâches continuer.

**Trois points forts : Rester éveillé · Paramètres · Barre des menus**

- **Rester éveillé** : toujours actif, uniquement pendant les tâches (messages en attente, tâches de fond et délai de grâce), ou après extinction et verrouillage de l’écran.
- **Paramètres** : réglez le mode, la politique d’extinction de l’écran, le délai, l’icône et les rappels de la barre des menus dans l’onglet **Settings** de la page du plugin.
- **Barre des menus** : la baleine montre l’état d’un coup d’œil (inactive monochrome ; en exécution, bleu avec balayage ; terminée non consultée, bleu uni ; en attente de confirmation, or avec balayage ; les couleurs s’adaptent aux barres claires et sombres) et ouvre les tâches, une nouvelle conversation, le changement de mode, le redémarrage ou la fermeture.

## Installation en un clic (pour débutants)

Ouvre DeepSeek Harness, copie le message ci-dessous dans le chat et laisse DeepSeek installer et activer le plugin pour toi :

```text
Utilise le gestionnaire de plugins de DeepSeek Harness pour installer et activer le plugin dsh-awake-for-macos (Awake for macOS). Privilégie le paquet npm dsh-awake-for-macos ; s’il n’est pas disponible, utilise ce paquet d’installation : https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz. Vérifie qu’il est activé et dis-moi si un redémarrage est nécessaire ; si tu as besoin de mon accord, guide-moi étape par étape.
```

Si DeepSeek te demande de confirmer des autorisations, d’activer le plugin ou de redémarrer l’application, suis simplement ses indications.

## Fonctionnalités

- **Trois modes** : `Désactivé`, `Toujours actif` et `Uniquement avec des tâches`.
- **Mode tâches** : garde le Mac éveillé tant qu’un agent, un message d’agent en attente ou une tâche en arrière-plan est actif ; une fois tout terminé, le verrouillage est libéré après un délai de grâce (60 secondes par défaut, réglable de 0 à 300 secondes).
- **Continuer après l’extinction et le verrouillage de l’écran** (facultatif) : l’écran peut s’éteindre et se verrouiller selon les réglages de macOS pendant que le système reste éveillé et que les tâches continuent. Désactivé, l’écran reste allumé lui aussi.
- **Soleil en haut à droite** : un clic bascule entre désactivé et le dernier mode utilisé ; la petite flèche ouvre le panneau pour choisir le mode et l’option d’écran. Un clic hors du panneau, un changement de focus ou `Échap` le ferme.
- **Page de réglages du plugin** : `Plugins → Awake for macOS → Settings` affiche l’état en direct, le sélecteur de mode et l’interrupteur d’écran ; l’onglet « Overview » de la même page présente ce guide.
- **Actions globales** : le menu du compte contient **Reload page** (recharger la page) et **Restart app** (redémarrer l’application), disponibles depuis les conversations, Plugins, Réglages et les autres pages. Avec des tâches en cours, le redémarrage demande d’abord confirmation.
- **Natif et léger** : utilise uniquement le processus `caffeinate` intégré à macOS, lié à la durée de vie de l’hôte DSH ; ne modifie pas les réglages d’énergie du système et ne demande pas de droits root.
- **Icône de barre des menus** : affiche le logo officiel DSH dans la barre des menus de macOS avec les tâches en cours et récentes, l’ouverture d’une session, une nouvelle conversation, le rechargement de la page, les modes anti-veille, le redémarrage et la fermeture. Peut être désactivée dans les réglages de barre des menus du plugin.
- **Interface** : composants officiels [Radix Themes](https://www.radix-ui.com/themes), avec thèmes clair et sombre.

## Captures d’écran

| Page de réglages du plugin | Actions globales du menu du compte |
| --- | --- |
| ![Page de réglages du plugin](../../assets/screenshot-2.png) | ![Actions globales](../../assets/screenshot-3.png) |

## Configuration requise

- DeepSeek Harness Desktop sous macOS
- DSH `^0.4.0-rc.1`
- macOS 13 ou version ultérieure
- macOS uniquement ; Linux et Windows ne lancent jamais `caffeinate`

## Installation

### Option 1 : installer le paquet de la Release (recommandé)

```sh
dsh plugin add https://github.com/BlueGene89/dsh-awake-for-macos/releases/download/v0.9.11/dsh-awake-for-macos-0.9.11.tgz
```

Vous pouvez aussi ouvrir **Plugins → Add plugin** dans DeepSeek Harness Desktop et coller l’URL du paquet.

### Option 2 : installer depuis GitHub

```sh
dsh plugin add github:BlueGene89/dsh-awake-for-macos
```

Le fichier `client.js` déjà compilé est inclus : aucune compilation n’a lieu pendant l’installation.

### Lier un dépôt local

```sh
dsh plugin --profile desktop add link:/chemin/absolu/dsh-awake-for-macos
```

## Utilisation

### Soleil en haut à droite

- Clic sur le soleil : bascule entre désactivé et le dernier mode utilisé.
- Clic sur la flèche : ouvre le panneau pour choisir `Désactivé` / `Toujours` / `Tâches uniquement`, ou activer **Continuer après l’extinction et le verrouillage de l’écran**.
- Survolez le soleil pour voir l’état actuel.

### Page de réglages du plugin

Ouvrez `Plugins → Awake for macOS → Settings` pour voir l’état en direct et le processus `caffeinate` actif, changer de mode, activer ou non l’extinction de l’écran et régler le délai de grâce en mode tâches.

### Actions globales

Ouvrez le menu du compte en bas à gauche. Entre **Settings** et **Send feedback**, vous trouverez :

- **Reload page** : recharge uniquement l’interface, sans redémarrer l’hôte ni interrompre les tâches en cours.
- **Restart app** : redémarre DeepSeek Harness et son hôte ; si des tâches sont en cours, une boîte de confirmation s’affiche d’abord.

### Barre des menus

Le logo officiel DSH (baleine) apparaît dans la barre des menus de macOS. Cliquez pour ouvrir le menu :

- **Tâches en cours / récentes** : cliquez sur une tâche pour ouvrir sa session
- **Nouvelle conversation** : crée et ouvre une session vide
- **Open DeepSeek Harness** et **Reload page**
- **Anti-veille** : Désactivé / Toujours actif / Uniquement avec des tâches
- **Restart app…** et **Quit DeepSeek Harness…** : demande confirmation si des tâches sont en cours

Désactivez **Show DSH icon in the menu bar** dans `Plugins → Awake for macOS → Settings → Menu bar`.

La baleine de la barre des menus a quatre états : **au repos**, elle utilise l’icône monochrome par défaut (blanche sur une barre sombre, sombre sur une barre claire) ; **pendant qu’une tâche s’exécute**, elle devient bleue (bleu de marque DeepSeek `#4D6BFE` sur barre claire, éclairci en `#7C94FF` sur barre sombre) avec un balayage lumineux doux répété ; **quand une tâche est terminée et attend votre consultation**, elle reste bleu uni sans balayage ; **pendant l’attente de votre confirmation ou autorisation**, elle devient or chaud (`#B45309` sur barre claire, `#FACD68` sur barre sombre) avec le même balayage (l’or est prioritaire sur le bleu). Elle redevient monochrome une fois toutes les tâches terminées et consultées. Le mode contraste élevé renforce encore le contraste. Avec « Réduire les animations » activé dans macOS ou le balayage désactivé dans `Plugins → Awake for macOS → Settings → Menu bar → Continuous light-sweep reminder`, le balayage s’arrête ; l’exécution et les tâches terminées non consultées apparaissent alors toutes deux en bleu statique.

![États de la barre des menus : repos monochrome, balayage bleu en exécution, bleu uni terminé à consulter et balayage or en attente de confirmation](../../assets/menu-bar-attention.png)

## Configuration

Les réglages sont stockés dans la configuration des plugins du profil DSH et s’appliquent immédiatement.

| Clé | Valeur par défaut | Valeurs | Description |
| --- | --- | --- | --- |
| `mode` | `off` | `off` / `always` / `task` | Désactivé / toujours actif / uniquement avec des tâches |
| `allowDisplaySleep` | `false` | `true` / `false` | `true` : l’écran peut s’éteindre et se verrouiller pendant que le système reste éveillé ; `false` : l’écran reste allumé aussi |
| `graceSeconds` | `60` | `0`–`300` | Délai avant de libérer le verrouillage après la fin de toutes les tâches en mode `task` |
| `showInMenuBar` | `true` | `true` / `false` | Afficher l’icône DSH dans la barre des menus de macOS (bureau uniquement) |
| `attentionAnimation` | `true` | `true` / `false` | Répéter le balayage bleu / or pendant l’exécution ou l’attente d’une confirmation (désactivé = exécution et tâches terminées non consultées toutes deux en bleu statique ; « Réduire les animations » macOS prioritaire) |

## Fonctionnement et confidentialité

- L’anti-veille repose uniquement sur un processus enfant `caffeinate` aux arguments fixes, lié au processus hôte DSH ; il s’arrête à la fermeture de DSH ou à la désactivation ou suppression du plugin.
- Aucun réglage d’énergie du système n’est modifié ; ni `sudo` ni service d’arrière-plan ne sont nécessaires.
- L’état et la configuration ne sont lus et écrits que via des routes DSH locales sur l’interface de bouclage ; aucune donnée n’est envoyée à des tiers.
- Le redémarrage de l’application rouvre l’application actuelle localement avec `open`.

## Développement

Nécessite Node.js 22+ et npm :

```sh
# installer les dépendances de l’interface et recompiler client.js
cd ui
npm ci
npm run build

# exécuter toutes les vérifications depuis la racine du dépôt
cd ..
npm run check
```

Structure du dépôt :

- `index.js`, `lib/` — logique de l’hôte DSH et contrôle de l’application macOS
- `client.js` — paquet navigateur précompilé
- `ui/` — source de l’interface (React + Radix Themes officiel) et script de compilation
- `test/` — tests unitaires de la machine à états et du contrôle de l’application
- `locale/` — métadonnées multilingues et points d’entrée des pages de description

## Licence

[MIT](../../LICENSE)
