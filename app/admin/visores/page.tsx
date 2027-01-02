'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, ExternalLink, Trash2, Upload, RotateCcw } from 'lucide-react'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'
import VisorViewer from '@/components/VisorViewer'
import { VISOR, Visor, frameName, newVisorId } from '@/lib/visores'
import { RenderedFrame, renderVisorFrames } from '@/lib/visorRender'

const SITE = 'https://www.chillalabs.com.ar'
const MAX_STL_MB = 300
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })
type Step = 'idle' | 'rendering' | 'ready' | 'publishing' | 'done'

export default function AdminVisoresPage() {
  const [list, setList] = useState<Visor[] | null>(null)
  const [name, setName] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [step, setStep] = useState<Step>('idle')
  const [progress, setProgress] = useState({ done: 0, total: VISOR.rows * VISOR.cols })
  const [frames, setFrames] = useState<RenderedFrame[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [publishedId, setPublishedId] = useState('')
  const [copied, setCopied] = useState('')
  const [toDelete, setToDelete] = useState<string | null>(null)
  const stop = useRef(false)

  const reload = useCallback(() => fetch('/api/admin/visores', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(d => { if (d?.visores) setList(d.visores) }).catch(() => {}), [])
  useEffect(() => { reload() }, [reload])
  useEffect(() => () => { Object.values(urls).forEach(URL.revokeObjectURL) }, [urls])

  const frameUrl = useCallback((r: number, c: number) => urls[frameName(r, c)] ?? '', [urls])
  const hiFrameUrl = useCallback((r: number, c: number) => urls[frameName(r, c, true)] ?? '', [urls])
  const link = (id: string) => `${SITE}/visor/${id}`
  const copy = async (what: string, value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(what); setTimeout(() => setCopied(''), 2200) } catch { setError('No se pudo copiar. Seleccioná el enlace y copialo a mano.') }
  }

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const all = [...(e.target.files ?? [])].filter(f => /\.stl$/i.test(f.name))
    e.target.value = ''
    if (!all.length) return setError('Elegí al menos un archivo .stl.')
    if (all.some(f => f.size > MAX_STL_MB * 1024 * 1024)) return setError(`Algún archivo pesa más de ${MAX_STL_MB} MB.`)
    setError(null); setFiles(all)
    if (!name.trim()) setName(all[0].name.replace(/\.stl$/i, '').replace(/[_-]+/g, ' ').trim())
  }

  const reset = () => { setStep('idle'); setFrames([]); setUrls({}); setFiles([]); setName(''); setPublishedId(''); setError(null) }

  const generate = async () => {
    if (!files.length) return setError('Elegí el STL de la figura.')
    if (name.trim().length < 2) return setError('Poné un nombre para el enlace.')
    setError(null); setStep('rendering'); stop.current = false; setProgress({ done: 0, total: VISOR.rows * VISOR.cols })
    try {
      const bufs = await Promise.all(files.map(f => f.arrayBuffer()))
      const out = await renderVisorFrames(bufs, (done, total) => setProgress({ done, total }), () => stop.current)
      const map: Record<string, string> = {}
      out.forEach(f => { map[f.name] = URL.createObjectURL(f.blob) })
      setFrames(out); setUrls(map); setStep('ready')
    } catch (e) {
      setStep('idle'); setError(e instanceof Error ? e.message : 'No pude generar las vistas. Probá con otro archivo.')
    }
  }

  const publish = async () => {
    setError(null); setStep('publishing'); setProgress({ done: 0, total: frames.length })
    const id = newVisorId(name)
    let done = 0, failed: string | null = null
    const queue = [...frames]
    const upload = async (f: RenderedFrame) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        const fd = new FormData(); fd.set('id', id); fd.set('name', f.name); fd.set('file', new File([f.blob], f.name, { type: 'image/jpeg' }))
        const res = await fetch('/api/admin/visores/frame', { method: 'POST', body: fd, credentials: 'include' }).catch(() => null)
        if (res?.ok) return
        if (attempt === 1) failed = (await res?.json().catch(() => ({})))?.error || 'Se cortó la conexión.'
      }
    }
    await Promise.all(Array.from({ length: 4 }, async () => { for (let f = queue.shift(); f && !failed; f = queue.shift()) { await upload(f); if (!failed) setProgress({ done: ++done, total: frames.length }) } }))
    if (failed) { setStep('ready'); return setError(`No se pudo subir todo (${failed}). Tocá "Publicar" para reintentar.`) }
    const res = await fetch('/api/admin/visores', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, name: name.trim() }) })
    const d = await res.json().catch(() => ({}))
    if (!res.ok) { setStep('ready'); return setError(d.error || 'No se pudo crear el enlace.') }
    setPublishedId(id); setStep('done'); reload()
  }

  const remove = async (id: string) => {
    setError(null)
    const res = await fetch(`/api/admin/visores?id=${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'include' })
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error || 'No se pudo eliminar.')
    setToDelete(null); setList(l => (l ?? []).filter(v => v.id !== id))
  }

  const pct = Math.round((progress.done / Math.max(1, progress.total)) * 100)
  const sorted = useMemo(() => list ?? [], [list])

  return (
    <>
      <AdminHeader title="Visores 360°" subtitle="Subí el STL de una figura a pedido y pasale un enlace a tu cliente para que la vea girando. El STL no se sube al sitio: solo se guardan imágenes." />
      {error && <ErrorAlert title="No se pudo completar" message={error} />}

      <section className="a-card">
        <h2>Nuevo visor</h2>
        {step === 'idle' && (
          <div className="a-form-grid">
            <label className="a-field"><span>Nombre (aparece en el enlace)</span><input className="a-input" value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Patchouli" maxLength={60} /></label>
            <div className="a-field"><span>Archivo STL</span>
              <label className="a-btn-outline a-btn-sm vz-file"><Upload size={15} /> {files.length ? `${files.length} archivo(s) elegido(s)` : 'Elegir STL'}<input type="file" accept=".stl" multiple hidden onChange={pick} /></label>
              <small className="a-note">Si la figura viene en varias piezas ya armadas en su lugar, elegí todas juntas. Lo ideal es un solo STL con la figura pegada.</small>
            </div>
            <div className="a-field full"><button type="button" className="a-btn" onClick={generate} disabled={!files.length}>Generar vistas</button></div>
          </div>
        )}

        {step === 'rendering' && (
          <div>
            <p className="a-note">Generando las vistas en tu compu… no cierres esta pestaña. Puede tardar un par de minutos con modelos pesados.</p>
            <div className="vz-bar"><i style={{ width: `${pct}%` }} /></div>
            <p className="a-note">{progress.done} de {progress.total}</p>
            <button type="button" className="a-btn-outline a-btn-sm" onClick={() => { stop.current = true }}>Cancelar</button>
          </div>
        )}

        {(step === 'ready' || step === 'publishing') && (
          <div>
            <p className="a-note">Así lo va a ver tu cliente. Girala y probá el zoom; si está bien, publicá para crear el enlace.</p>
            <div className="vz-prev"><VisorViewer frameUrl={frameUrl} hiFrameUrl={hiFrameUrl} rows={VISOR.rows} cols={VISOR.cols} w={VISOR.w} h={VISOR.h} bg={VISOR.bg} /></div>
            {step === 'publishing' && <><div className="vz-bar"><i style={{ width: `${pct}%` }} /></div><p className="a-note">Subiendo {progress.done} de {progress.total}…</p></>}
            <div className="a-head-actions" style={{ marginTop: 12 }}>
              <button type="button" className="a-btn" onClick={publish} disabled={step === 'publishing'}>{step === 'publishing' ? 'Publicando…' : 'Publicar y crear enlace'}</button>
              <button type="button" className="a-btn-outline" onClick={reset} disabled={step === 'publishing'}><RotateCcw size={15} /> Empezar de nuevo</button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div>
            <div className="a-alert ok" role="status"><Check size={18} /><div><b>Listo, el visor ya está publicado.</b></div></div>
            <div className="a-field full"><span>Enlace para tu cliente</span>
              <div className="a-rv-copy"><input className="a-input" readOnly value={link(publishedId)} onFocus={e => e.currentTarget.select()} />
                <button type="button" className="a-btn-outline a-btn-sm" onClick={() => copy('new', link(publishedId))}>{copied === 'new' ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar enlace</>}</button></div>
            </div>
            <button type="button" className="a-btn-outline" style={{ marginTop: 12 }} onClick={reset}>Hacer otro</button>
          </div>
        )}
      </section>

      <section className="a-card" style={{ marginTop: 16 }}>
        <h2>Visores publicados</h2>
        {list === null ? <p className="a-note">Cargando…</p> : !sorted.length ? <p className="a-note">Todavía no publicaste ninguno.</p> : (
          <ul className="vz-list">
            {sorted.map(v => (
              <li key={v.id}>
                <div><b>{v.name}</b><small>{fmtDate(v.createdAt)}</small></div>
                <div className="vz-row-actions">
                  <button type="button" className="a-btn-outline a-btn-sm" onClick={() => copy(v.id, link(v.id))}>{copied === v.id ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar enlace</>}</button>
                  <a className="a-btn-outline a-btn-sm" href={`/visor/${v.id}`} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Abrir</a>
                  {toDelete === v.id
                    ? <><button type="button" className="a-btn-sm a-btn-danger" onClick={() => remove(v.id)}>Sí, eliminar</button><button type="button" className="a-btn-outline a-btn-sm" onClick={() => setToDelete(null)}>No</button></>
                    : <button type="button" className="a-btn-outline a-btn-sm" onClick={() => setToDelete(v.id)} aria-label={`Eliminar ${v.name}`}><Trash2 size={14} /></button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
