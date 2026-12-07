/**
 * m3u.js
 * Lectura de listas M3U (y tablas markdown de listas IPTV) y conversión al formato de canales de la app.
 * Lo usan el botón "Agregar lista" de la app y el comando `npm run m3u`.
 */

export const CATEGORIES = ['Locales', 'Noticias', 'Deportes', 'Películas', 'Series y Entretenimiento',
  'Documentales', 'Infantiles', 'Música', 'Internacional']

// Enlaces de GitHub "blob" → versión "raw" (que sí se puede descargar)
export function toRawUrl(url) {
  return url.trim().replace(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\//, 'https://raw.githubusercontent.com/$1/$2/')
}

const cleanName = (s) => (s || '').replace(/Ⓖ|Ⓨ|Ⓢ/g, '').trim()

function attr(line, name) {
  return (line.match(new RegExp(`${name}="([^"]*)"`, 'i')) || [])[1]?.trim() || ''
}

function parseM3U(text) {
  const entries = []
  let current = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('#EXTINF')) {
      // El nombre va después de la última coma que no está dentro de comillas
      const name = line.replace(/^#EXTINF[^,]*?((?:"[^"]*"[^,]*?)*),/, '').trim()
      current = {
        name: cleanName(name || attr(line, 'tvg-name')),
        tvgId: attr(line, 'tvg-id'),
        logo: attr(line, 'tvg-logo'),
        country: attr(line, 'tvg-country'),
        group: attr(line, 'group-title'),
        encrypted: false,
      }
    } else if (line.startsWith('#KODIPROP') && current && /license/i.test(line)) {
      current.encrypted = true
    } else if (!line.startsWith('#') && current) {
      entries.push({ ...current, url: line })
      current = null
    }
  }
  return entries
}

// Listas en tabla markdown (| # | Channel | Link | Logo | EPG id |)
function parseMarkdownTable(text) {
  return text.split(/\r?\n/)
    .filter(l => /^\|\s*\d+\s*\|/.test(l))
    .map(l => {
      const cells = l.split('|').map(c => c.trim())
      return {
        name: cleanName(cells[2]),
        url: (cells[3]?.match(/\((https?:[^)]+)\)/) || [])[1] || '',
        logo: (cells[4]?.match(/src="([^"]+)"/) || [])[1] || '',
        tvgId: cells[5] || '',
        country: '',
        group: '',
        encrypted: false,
      }
    })
    .filter(e => e.url)
}

/** Devuelve las entradas crudas de una lista (M3U o tabla markdown). */
export function parsePlaylist(text) {
  const entries = parseM3U(text)
  return entries.length ? entries : parseMarkdownTable(text)
}

const RULES = [
  [/notic|news|informa/i, 'Noticias'],
  [/deport|sport|futbol|fútbol|espn|tyc/i, 'Deportes'],
  [/infantil|kids|niñ|cartoon|anima/i, 'Infantiles'],
  [/m[uú]sic|radio|hits/i, 'Música'],
  [/pel[ií]cul|cine|movie|film/i, 'Películas'],
  [/document|cultura|ciencia|history|natur/i, 'Documentales'],
  [/serie|entreten|realit|novela|show/i, 'Series y Entretenimiento'],
]

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const normUrl = (u) => (u || '').trim()

/** Todas las URLs (principal + alternativas) de una lista de canales. */
export function channelUrls(channels) {
  return channels.flatMap(c => [c.url, ...(c.urlAlt || []).map(a => a.url)]).map(normUrl).filter(Boolean)
}

/**
 * Convierte el texto de una lista a canales nuevos, omitiendo los que ya existen por URL.
 * @returns {{ total: number, added: Array, duplicated: number, encrypted: number }}
 */
export function importPlaylist(text, existingChannels, { defaultCategory = 'Locales', defaultCountry = '' } = {}) {
  const knownUrls = new Set(channelUrls(existingChannels))
  const knownIds = new Set(existingChannels.map(c => c.id))
  const entries = parsePlaylist(text)
  const added = []
  let duplicated = 0
  let encrypted = 0

  for (const e of entries) {
    const url = normUrl(e.url)
    if (!/^https?:\/\//i.test(url)) continue
    if (e.encrypted) { encrypted++; continue }
    if (knownUrls.has(url)) { duplicated++; continue }
    knownUrls.add(url)

    const country = (e.country || defaultCountry).toUpperCase()
    const base = `${country ? country.toLowerCase() + '-' : ''}${slug(e.name) || 'canal'}`
    let id = base
    for (let n = 2; knownIds.has(id); n++) id = `${base}-${n}`
    knownIds.add(id)

    const text = `${e.group} ${e.name}`
    added.push({
      id,
      name: e.name || 'Canal',
      logo: e.logo || '/logo.webp',
      url,
      category: RULES.find(([re]) => re.test(text))?.[1] || defaultCategory,
      country,
      streamType: /\.mpd(\?|$)/i.test(url) ? 'dash' : 'hls',
      tvgId: e.tvgId,
    })
  }

  return { total: entries.length, added, duplicated, encrypted }
}
