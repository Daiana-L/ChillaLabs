'use client'
import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Eye, EyeOff, Pencil, Plus, Star, Trash2, X } from 'lucide-react'
import { Review, ReviewStatus, REVIEW_LIMITS as L, reviewInvite } from '@/lib/reviews'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'
import ImageField from '@/components/admin/ImageField'

const SITE = 'https://www.chillalabs.com.ar'
const TABS: { id: ReviewStatus; label: string }[] = [
  { id: 'pending', label: 'Para revisar' }, { id: 'approved', label: 'Publicadas' }, { id: 'hidden', label: 'Ocultas' },
]
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })

function Stars({ n }: { n: number }) {
  return <span className="a-rv-stars" role="img" aria-label={`${n} de 5`}>{[1, 2, 3, 4, 5].map(i => <Star key={i} size={15} fill={i <= n ? 'currentColor' : 'none'} className={i <= n ? 'on' : ''} />)}</span>
}

export default function AdminResenasPage() {
  const [list, setList] = useState<Review[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [tab, setTab] = useState<ReviewStatus>('pending')
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [draft, setDraft] = useState({ name: '', city: '', figure: '', text: '', rating: 5 })
  const [toDelete, setToDelete] = useState<Review | null>(null)
  const [adding, setAdding] = useState(false)
  const [manual, setManual] = useState({ name: '', city: '', figure: '', text: '', rating: 5, p1: '', p2: '', p3: '' })
  const [manualError, setManualError] = useState('')
  const [inviteFig, setInviteFig] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [copied, setCopied] = useState('')

  const reload = () => fetch('/api/admin/reviews', { credentials: 'include' }).then(r => (r.ok ? r.json() : null))
    .then(d => { if (d?.reviews) { setList(d.reviews); setLoadError(false) } else setLoadError(true) }).catch(() => setLoadError(true))
  useEffect(() => { reload() }, [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t) }, [msg])

  const counts = useMemo(() => ({
    pending: list?.filter(r => r.status === 'pending').length ?? 0,
    approved: list?.filter(r => r.status === 'approved').length ?? 0,
    hidden: list?.filter(r => r.status === 'hidden').length ?? 0,
  }), [list])
  const shown = (list ?? []).filter(r => r.status === tab)

  const link = useMemo(() => {
    const q = new URLSearchParams()
    if (inviteFig.trim()) q.set('figura', inviteFig.trim())
    if (inviteName.trim()) q.set('nombre', inviteName.trim())
    const s = q.toString()
    return `${SITE}/opinar${s ? `?${s}` : ''}`
  }, [inviteFig, inviteName])
  const message = reviewInvite(link, inviteFig)
  const copy = async (what: string, value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(what); setTimeout(() => setCopied(''), 2200) } catch { setError('No se pudo copiar. Seleccioná el texto y copialo a mano.') }
  }

  const patch = async (id: string, changes: Partial<Review>, ok: string) => {
    setBusyId(id); setError(null)
    try {
      const res = await fetch('/api/admin/reviews', { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...changes }) })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(d.error || 'No se pudo guardar.')
      setList(l => (l ?? []).map(r => (r.id === id ? d.review : r))); setMsg(ok); return true
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar.'); return false } finally { setBusyId(null) }
  }
  const doDelete = async () => {
    if (!toDelete) return
    setBusyId(toDelete.id); setError(null)
    try {
      const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(toDelete.id)}`, { method: 'DELETE', credentials: 'include' })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'No se pudo eliminar.')
      setList(l => (l ?? []).filter(r => r.id !== toDelete.id)); setMsg('Opinión eliminada.'); setToDelete(null)
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo eliminar.') } finally { setBusyId(null) }
  }
  const startEdit = (r: Review) => { setEditId(r.id); setDraft({ name: r.name, city: r.city || '', figure: r.figure || '', text: r.text, rating: r.rating }) }
  const saveEdit = async (id: string) => { if (await patch(id, draft, 'Cambios guardados.')) setEditId(null) }

  const addManual = async (e: React.FormEvent) => {
    e.preventDefault(); setManualError('')
    if (manual.name.trim().length < L.nameMin) return setManualError('Escribí el nombre.')
    if (manual.text.trim().length < L.textMin) return setManualError('Escribí el comentario.')
    setBusyId('new')
    try {
      const photos = [manual.p1, manual.p2, manual.p3].filter(Boolean)
      const res = await fetch('/api/admin/reviews', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...manual, photos, status: 'approved' }) })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(d.error || 'No se pudo guardar.')
      setList(l => [d.review, ...(l ?? [])]); setTab('approved'); setAdding(false)
      setManual({ name: '', city: '', figure: '', text: '', rating: 5, p1: '', p2: '', p3: '' }); setMsg('Opinión publicada.')
    } catch (err) { setManualError(err instanceof Error ? err.message : 'No se pudo guardar.') } finally { setBusyId(null) }
  }

  return (
    <>
      <AdminHeader title="Reseñas" subtitle="Las opiniones que dejan tus clientes. Las que aprobás aparecen en la portada.">
        <button type="button" className="a-btn" onClick={() => setAdding(a => !a)}><Plus size={16} /> Cargar una a mano</button>
      </AdminHeader>

      {msg && <div className="a-alert ok" role="status"><Check size={18} /><div><b>{msg}</b></div></div>}
      {error && <ErrorAlert title="No se pudo completar la acción" message={error} />}
      {loadError && <ErrorAlert title="No se pudieron cargar las reseñas" message="Revisá tu conexión y probá de nuevo."><button className="a-btn-outline a-btn-sm" onClick={reload}>Reintentar</button></ErrorAlert>}

      <section className="a-card a-rv-invite">
        <h2>Pedile una opinión a un cliente</h2>
        <p className="a-note">Mandale este enlace cuando reciba su figura. Si completás la figura y el nombre, el formulario ya le aparece con esos datos.</p>
        <div className="a-form-grid">
          <label className="a-field"><span>Figura (opcional)</span><input className="a-input" value={inviteFig} onChange={e => setInviteFig(e.target.value)} placeholder="Ej: Frieren" /></label>
          <label className="a-field"><span>Nombre del cliente (opcional)</span><input className="a-input" value={inviteName} onChange={e => setInviteName(e.target.value)} placeholder="Ej: Sofi" /></label>
          <div className="a-field full"><span>Enlace</span>
            <div className="a-rv-copy"><input className="a-input" readOnly value={link} onFocus={e => e.currentTarget.select()} />
              <button type="button" className="a-btn-outline a-btn-sm" onClick={() => copy('link', link)}>{copied === 'link' ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar enlace</>}</button></div>
          </div>
          <div className="a-field full"><span>Mensaje para WhatsApp</span>
            <textarea className="a-input" readOnly rows={3} value={message} onFocus={e => e.currentTarget.select()} />
            <button type="button" className="a-btn-outline a-btn-sm" onClick={() => copy('msg', message)}>{copied === 'msg' ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar mensaje</>}</button>
          </div>
        </div>
      </section>

      {adding && (
        <form className="a-card a-rv-add" onSubmit={addManual}>
          <h2>Cargar una opinión a mano</h2>
          <p className="a-note">Para un comentario que te llegó por WhatsApp o Instagram. Pedile permiso al cliente antes de publicarlo. Se publica enseguida.</p>
          {manualError && <ErrorAlert title="Revisá este dato" message={manualError} />}
          <div className="a-form-grid">
            <label className="a-field"><span>Nombre</span><input className="a-input" value={manual.name} maxLength={L.nameMax} onChange={e => setManual({ ...manual, name: e.target.value })} /></label>
            <label className="a-field"><span>Ciudad (opcional)</span><input className="a-input" value={manual.city} maxLength={L.cityMax} onChange={e => setManual({ ...manual, city: e.target.value })} /></label>
            <label className="a-field"><span>Figura (opcional)</span><input className="a-input" value={manual.figure} maxLength={L.figureMax} onChange={e => setManual({ ...manual, figure: e.target.value })} /></label>
            <label className="a-field"><span>Estrellas</span>
              <select className="a-input" value={manual.rating} onChange={e => setManual({ ...manual, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
            <label className="a-field full"><span>Comentario</span><textarea className="a-input" rows={4} value={manual.text} maxLength={L.textMax} onChange={e => setManual({ ...manual, text: e.target.value })} /></label>
            <div className="a-field full a-rv-photos-in">
              <ImageField label="Foto 1 (opcional)" value={manual.p1} onChange={v => setManual(m => ({ ...m, p1: v }))} />
              <ImageField label="Foto 2 (opcional)" value={manual.p2} onChange={v => setManual(m => ({ ...m, p2: v }))} />
              <ImageField label="Foto 3 (opcional)" value={manual.p3} onChange={v => setManual(m => ({ ...m, p3: v }))} />
            </div>
          </div>
          <div className="a-rv-actions">
            <button type="button" className="a-btn-outline" onClick={() => setAdding(false)}>Cancelar</button>
            <button type="submit" className="a-btn" disabled={busyId === 'new'}>{busyId === 'new' ? 'Guardando…' : 'Publicar opinión'}</button>
          </div>
        </form>
      )}

      <div className="a-seg a-rv-tabs" role="tablist">
        {TABS.map(t => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label} <span>{counts[t.id]}</span></button>)}
      </div>

      <div className="a-rv-list">
        {!list && !loadError && <p className="a-empty">Cargando…</p>}
        {list && shown.length === 0 && <p className="a-empty">{tab === 'pending' ? 'No hay opiniones para revisar.' : tab === 'approved' ? 'Todavía no publicaste ninguna. Cuando apruebes una, aparece en la portada.' : 'No hay opiniones ocultas.'}</p>}
        {shown.map(r => {
          const editing = editId === r.id
          const busy = busyId === r.id
          return (
            <article className="a-card a-rv-item" key={r.id}>
              <header>
                <div><Stars n={editing ? draft.rating : r.rating} /> <b>{r.name}</b>{r.city && <span> · {r.city}</span>}</div>
                <small>{fmtDate(r.createdAt)}{r.source === 'manual' ? ' · cargada a mano' : ''}</small>
              </header>
              {editing ? (
                <div className="a-form-grid">
                  <label className="a-field"><span>Nombre</span><input className="a-input" value={draft.name} maxLength={L.nameMax} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
                  <label className="a-field"><span>Ciudad</span><input className="a-input" value={draft.city} maxLength={L.cityMax} onChange={e => setDraft({ ...draft, city: e.target.value })} /></label>
                  <label className="a-field"><span>Figura</span><input className="a-input" value={draft.figure} maxLength={L.figureMax} onChange={e => setDraft({ ...draft, figure: e.target.value })} /></label>
                  <label className="a-field"><span>Estrellas</span>
                    <select className="a-input" value={draft.rating} onChange={e => setDraft({ ...draft, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
                  <label className="a-field full"><span>Comentario</span><textarea className="a-input" rows={4} value={draft.text} maxLength={L.textMax} onChange={e => setDraft({ ...draft, text: e.target.value })} /></label>
                </div>
              ) : (
                <>
                  {r.figure && <p className="a-rv-fig">Pidió: <b>{r.figure}</b></p>}
                  <p className="a-rv-text">{r.text}</p>
                </>
              )}
              {r.photos.length > 0 && (
                <div className="a-rv-photos">
                  {r.photos.map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" aria-label={`Ver foto ${i + 1}`}><img src={u} alt="" /></a>)}
                </div>
              )}
              <div className="a-rv-actions">
                {editing ? (
                  <>
                    <button type="button" className="a-btn-outline a-btn-sm" onClick={() => setEditId(null)}><X size={14} /> Cancelar</button>
                    <button type="button" className="a-btn a-btn-sm" disabled={busy} onClick={() => saveEdit(r.id)}><Check size={14} /> Guardar cambios</button>
                  </>
                ) : (
                  <>
                    {r.status !== 'approved' && <button type="button" className="a-btn a-btn-sm" disabled={busy} onClick={() => patch(r.id, { status: 'approved' }, 'Publicada en la portada.')}><Eye size={14} /> Publicar</button>}
                    {r.status === 'approved' && <button type="button" className="a-btn-outline a-btn-sm" disabled={busy} onClick={() => patch(r.id, { status: 'hidden' }, 'Opinión oculta: ya no se ve en la web.')}><EyeOff size={14} /> Ocultar</button>}
                    {r.status === 'pending' && <button type="button" className="a-btn-outline a-btn-sm" disabled={busy} onClick={() => patch(r.id, { status: 'hidden' }, 'Opinión oculta.')}><EyeOff size={14} /> Ocultar</button>}
                    <button type="button" className="a-btn-outline a-btn-sm" onClick={() => startEdit(r)}><Pencil size={14} /> Editar</button>
                    <button type="button" className="a-btn-outline a-btn-sm a-danger" onClick={() => setToDelete(r)}><Trash2 size={14} /> Eliminar</button>
                  </>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {toDelete && (
        <div className="a-modal-back" onClick={() => !busyId && setToDelete(null)}>
          <div className="a-modal small" role="dialog" aria-modal="true" aria-labelledby="rdel-t" onClick={e => e.stopPropagation()}>
            <h2 id="rdel-t" className="a-confirm-t">¿Eliminar la opinión de {toDelete.name}?</h2>
            <p className="a-confirm-p">Se borra para siempre, con sus fotos. Si solo querés que no se vea, usá <b>Ocultar</b>.</p>
            <div className="a-modal-actions">
              <button type="button" className="a-btn-outline" onClick={() => setToDelete(null)} disabled={!!busyId}>Cancelar</button>
              <button type="button" className="a-btn a-btn-danger" disabled={!!busyId} onClick={doDelete}><Trash2 size={16} /> {busyId === toDelete.id ? 'Eliminando…' : 'Sí, eliminar'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
