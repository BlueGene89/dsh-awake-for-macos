import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'

const root = new URL('./', import.meta.url)
const radixCss = await readFile(new URL('./node_modules/@radix-ui/themes/styles.css', root), 'utf8')

// Radix Themes ships a standalone-app stylesheet that writes its design tokens
// to :root and generic .light/.dark classes. Inside DSH we mount Theme inside
// existing slots, so scope those tokens and every .rt-* selector to our own
// Radix Theme roots (and to portaled Theme roots that carry .radix-themes on
// the component element itself). This keeps the host's tokens and classes
// untouched while leaving Radix components fully styled.
function scopeRadixCss(source) {
  const rewritten = source
    .replace(/:root,\s*\.light,\s*\.light-theme\s*\{/g, '.radix-themes, .radix-themes.light, .radix-themes.light-theme {')
    .replace(/:is\(\.dark,\s*\.dark-theme\)/g, ':is(.radix-themes.dark, .radix-themes.dark-theme)')
    .replace(/(^|[\n}\s])\.dark,\s*\n?\s*\.dark-theme\s*\{/g, '$1.radix-themes.dark, .radix-themes.dark-theme {')
    .replace(/:root\s*\{/g, '.radix-themes {')
  const root = postcss.parse(rewritten)
  root.walkRules((rule) => {
    if (rule.parent && rule.parent.type === 'atrule' && /keyframes/.test(rule.parent.name)) return
    const selectors = rule.selectors ?? [rule.selector]
    const out = []
    let changed = false
    for (const raw of selectors) {
      const sel = raw.trim()
      if (sel.startsWith(':root')) {
        // Do not leak color-scheme or token selectors onto the DSH document.
        changed = true
        continue
      }
      if (!sel.includes('.radix-themes') && /^\[data-/.test(sel)) {
        // Accent/radius selectors may target a Theme root or its components;
        // restrict them to our Radix subtrees so host attributes cannot match.
        out.push(`.radix-themes${sel}`, `.radix-themes ${sel}`)
        changed = true
        continue
      }
      if (!sel.includes('.radix-themes')) {
        // Defense in depth: never let any .rt-* or utility selector from the
        // library match host DOM outside our Radix Theme roots/portals.
        // Portal surfaces (Select.Content, Tooltip.Content, etc.) receive the
        // .radix-themes class on the component element itself, so cover both
        // "Theme root is this element" and "this element is inside a Theme".
        out.push(`.radix-themes${sel}`, `.radix-themes ${sel}`)
        changed = true
        continue
      }
      out.push(raw)
    }
    if (changed) {
      if (out.length === 0) rule.remove()
      else rule.selectors = out
    }
  })
  return root.toString()
}

const css = scopeRadixCss(radixCss) + '\n' + (await readFile(new URL('./src/styles.css', root), 'utf8'))

const result = await build({
  entryPoints: [fileURLToPath(new URL('./src/client.jsx', root))],
  absWorkingDir: fileURLToPath(root),
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: ['chrome120', 'safari17'],
  jsx: 'transform',
  jsxFactory: 'h',
  jsxFragment: 'Fragment',
  external: ['react'],
  minify: true,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'awake-virtual-css',
      setup(b) {
        b.onResolve({ filter: /^virtual:awake-css$/ }, () => ({ path: 'awake-css', namespace: 'awake' }))
        b.onLoad({ filter: /.*/, namespace: 'awake' }, () => ({
          contents: `export default ${JSON.stringify(css)}`,
          loader: 'js',
        }))
      },
    },
  ],
})

const bundle = result.outputFiles[0].text
const wrapped = [
  "/* Built from ui/src/client.jsx by ui/build.mjs — edit source, not this file. */",
  "window.__ModuleLoader__.load({id:'dsh-awake-for-macos',factory:(require)=>{",
  'var module={exports:{}};var exports=module.exports;',
  bundle,
  'return module.exports;',
  '}});',
  '',
].join('\n')

await writeFile(new URL('../client.js', root), wrapped)
console.log(`built client.js: ${(wrapped.length / 1024).toFixed(1)} KiB`)
