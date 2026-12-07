// Descarga la guía de Chile de epgshare01 y guarda solo los canales que usa la app.
// Uso: npm run epg:cl
import { gunzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'

const SOURCE = 'https://epgshare01.online/epgshare01/epg_ripper_CL1.xml.gz'
const OUTPUT = 'public/data/epg-cl.xml'
const CHANNELS_FILE = 'src/data/demoChannels.json'

// Los ids de guía que usan los canales de la app
const channels = JSON.parse(readFileSync(CHANNELS_FILE, 'utf8'))
const wanted = new Set(channels.map(c => c.tvgId).filter(Boolean))

console.log(`Descargando ${SOURCE} ...`)
const res = await fetch(SOURCE)
if (!res.ok) throw new Error(`HTTP ${res.status}`)
const xml = gunzipSync(Buffer.from(await res.arrayBuffer())).toString('utf8')

const decode = s => s.replace(/&amp;/g, '&')
const keep = (re) => [...xml.matchAll(re)].filter(m => wanted.has(decode(m[1]))).map(m => m[0])

const channelTags   = keep(/<channel id="([^"]+)"[\s\S]*?<\/channel>/g)
const programmeTags = keep(/<programme\b[^>]*\bchannel="([^"]+)"[\s\S]*?<\/programme>/g)

const found = new Set(channelTags.map(t => decode(t.match(/id="([^"]+)"/)[1])))
writeFileSync(OUTPUT, [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<tv generator-info-name="update-epg-cl">',
  ...channelTags,
  ...programmeTags,
  '</tv>',
  '',
].join('\n'))

console.log(`Guardado ${OUTPUT}: ${found.size} canales, ${programmeTags.length} programas`)
console.log([...found].join('\n'))
