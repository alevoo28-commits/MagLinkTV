// Agrega los canales de una lista M3U a la lista de la app, salteando los que ya están (por URL).
//
// Uso:
//   npm run m3u -- <enlace-o-archivo.m3u> [--categoria "Locales"] [--pais CL] [--probar]
//
//   --categoria  categoría para los canales cuyo group-title no se reconoce (por defecto: Locales)
//   --pais       código de país si la lista no trae tvg-country
//   --probar     muestra lo que agregaría, sin guardar nada
import { readFileSync, writeFileSync } from 'node:fs'
import { CATEGORIES, importPlaylist, toRawUrl } from '../src/utils/m3u.js'

const CHANNELS_FILE = 'src/data/demoChannels.json'

// ─── Argumentos ───────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const flag = (name) => {
  const i = args.indexOf(name)
  if (i === -1) return undefined
  const value = args[i + 1]
  args.splice(i, 2)
  return value
}
const dryRun = args.includes('--probar')
if (dryRun) args.splice(args.indexOf('--probar'), 1)
const defaultCategory = flag('--categoria') || 'Locales'
const defaultCountry = flag('--pais') || ''
const source = args[0]

if (!source) {
  console.log('Uso: npm run m3u -- <enlace-o-archivo.m3u> [--categoria "Locales"] [--pais CL] [--probar]')
  process.exit(1)
}
if (!CATEGORIES.includes(defaultCategory)) {
  console.error(`Categoría inválida: "${defaultCategory}". Válidas: ${CATEGORIES.join(', ')}`)
  process.exit(1)
}

async function readSource(src) {
  if (/^https?:\/\//i.test(src)) {
    const res = await fetch(toRawUrl(src))
    if (!res.ok) throw new Error(`No se pudo descargar la lista (HTTP ${res.status})`)
    return res.text()
  }
  return readFileSync(src, 'utf8')
}

// ─── Main ─────────────────────────────────────────────────────────────────────
const channels = JSON.parse(readFileSync(CHANNELS_FILE, 'utf8'))
const { total, added, duplicated, encrypted } =
  importPlaylist(await readSource(source), channels, { defaultCategory, defaultCountry })

console.log(`Lista: ${total} canales`)
console.log(`  + ${added.length} nuevos`)
console.log(`  = ${duplicated} ya estaban (misma URL), omitidos`)
if (encrypted) console.log(`  × ${encrypted} con DRM, omitidos`)
for (const c of added) console.log(`    ${c.name} [${c.category}]`)

if (dryRun) {
  console.log('\nModo prueba: no se guardó nada.')
} else if (added.length) {
  // Los nuevos van antes de los canales de demo
  const demos = channels.filter(c => c.id.startsWith('demo-'))
  const rest = channels.filter(c => !c.id.startsWith('demo-'))
  writeFileSync(CHANNELS_FILE, JSON.stringify([...rest, ...added, ...demos], null, 2) + '\n')
  console.log(`\nGuardado en ${CHANNELS_FILE} (${rest.length + added.length + demos.length} canales en total)`)
}
