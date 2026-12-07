import { useState, useEffect, useRef } from 'react'
import { X, ListPlus, Link2, FileUp, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react'
import { importPlaylist, toRawUrl } from '../utils/m3u'

export function ImportListModal({ channels, customCount, onImport, onClearCustom, onClose }) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null) // { added, duplicated, encrypted, total }
  const [error, setError] = useState('')
  const inputRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  // Mientras la ventana está abierta, las teclas no llegan a la navegación del reproductor
  useEffect(() => {
    const handle = (e) => {
      e.stopImmediatePropagation()
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', handle, true)
    return () => window.removeEventListener('keydown', handle, true)
  }, [onClose])

  const processText = (text) => {
    const res = importPlaylist(text, channels)
    if (res.total === 0) {
      setError('No se encontraron canales. Revisá que sea una lista M3U válida.')
      return
    }
    onImport(res.added)
    setResult(res)
  }

  const loadFromUrl = async () => {
    const link = url.trim()
    if (!/^https?:\/\//i.test(link)) { setError('Pegá un enlace que empiece con http:// o https://'); return }
    setLoading(true); setError(''); setResult(null)
    try {
      const res = await fetch(toRawUrl(link))
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      processText(await res.text())
    } catch (err) {
      setError(err instanceof TypeError
        ? 'El servidor de esa lista no permite descargarla desde el navegador. Descargá el archivo y cargalo con "Elegir archivo".'
        : `No se pudo descargar la lista (${err.message}).`)
    } finally {
      setLoading(false)
    }
  }

  const loadFromFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(''); setResult(null)
    processText(await file.text())
  }

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in" onClick={onClose}>
      <div
        className="relative w-full max-w-lg rounded-3xl glass-panel overflow-hidden animate-scale-in"
        style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(0,229,255,0.1)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.6), transparent)' }} />

        {/* Header */}
        <div className="flex items-center gap-4 px-6 pt-6 pb-4">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-accent/10 border border-accent/25">
            <ListPlus size={20} className="text-accent" />
          </div>
          <div className="flex-1">
            <h2 className="text-white text-lg font-bold tracking-tight">Agregar lista de canales</h2>
            <p className="text-white/40 text-xs mt-0.5">M3U · los canales que ya están se omiten</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-all">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pb-6 flex flex-col gap-4">
          {/* URL */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link2 size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
              <input
                ref={inputRef}
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); loadFromUrl() } }}
                placeholder="https://.../lista.m3u"
                className="w-full rounded-2xl pl-10 pr-3 py-3 text-sm bg-white/5 text-white placeholder:text-white/25 outline-none ring-1 ring-white/10 focus:ring-accent/60 focus:bg-white/10 transition-all"
              />
            </div>
            <button
              onClick={loadFromUrl}
              disabled={loading}
              className="px-5 rounded-2xl bg-accent text-black text-sm font-bold hover:bg-accent/90 disabled:opacity-50 transition-all shadow-glow-sm"
            >
              {loading ? 'Cargando…' : 'Cargar'}
            </button>
          </div>

          {/* Archivo */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-white/30 text-[11px] uppercase tracking-widest">o</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-white/15 text-white/60 text-sm font-medium hover:border-accent/40 hover:text-white hover:bg-white/5 transition-all"
          >
            <FileUp size={16} /> Elegir archivo .m3u
          </button>
          <input ref={fileRef} type="file" accept=".m3u,.m3u8,.txt,.md,audio/x-mpegurl,application/x-mpegurl" className="hidden" onChange={loadFromFile} />

          {/* Resultado */}
          {result && (
            <div className="flex gap-3 p-4 rounded-2xl bg-accent/10 border border-accent/20">
              <CheckCircle2 size={18} className="text-accent shrink-0 mt-0.5" />
              <div className="text-sm text-white/80 leading-relaxed">
                <p className="text-white font-semibold">
                  {result.added.length > 0
                    ? `${result.added.length} canal${result.added.length === 1 ? '' : 'es'} agregado${result.added.length === 1 ? '' : 's'}`
                    : 'No hay canales nuevos'}
                </p>
                <p className="text-white/50 text-xs mt-1">
                  {result.total} en la lista · {result.duplicated} ya estaban
                  {result.encrypted > 0 && ` · ${result.encrypted} con DRM omitidos`}
                </p>
              </div>
            </div>
          )}
          {error && (
            <div className="flex gap-3 p-4 rounded-2xl bg-warning/10 border border-warning/25">
              <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" />
              <p className="text-sm text-white/80 leading-relaxed">{error}</p>
            </div>
          )}

          {/* Canales agregados */}
          {customCount > 0 && (
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <span className="text-white/40 text-xs">{customCount} canal{customCount === 1 ? '' : 'es'} agregado{customCount === 1 ? '' : 's'} desde listas</span>
              <button
                onClick={() => { if (window.confirm('¿Quitar todos los canales agregados desde listas?')) { onClearCustom(); setResult(null) } }}
                className="flex items-center gap-1.5 text-xs text-white/40 hover:text-red-400 transition-colors"
              >
                <Trash2 size={13} /> Quitar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
