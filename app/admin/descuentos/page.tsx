'use client'
import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X, Check, Copy, Pause, Play } from 'lucide-react'
import { Discount, uid, isDiscountUsable } from '@/lib/site'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'

const fmtDate = (d?: string) => (d ? d.split('-').reverse().join('/') : 'Sin vencimiento')

export default function AdminDescuentosPage() {
  const [list, setList] = useState<Discount[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [modal, setModal] = useState<'new' | 'edit' | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [percent, setPercent] = useState('10')
  const [expires, setExpires] = useState('')
  const [active, setActive] = useState(true)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toDelete, setToDelete] = useState<Discount | null>(null)

  const reload = () => fetch('/api/admin/discounts', { credentials: 'include' }).then(r => (r.ok ? r.json() : null))
    .then(d => { if (Array.isArray(d)) { setList(d); setLoadError(false) } else setLoadError(true) }).catch(() => setLoadError(true))
  useEffect(() => { reload() }, [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t) }, [msg])

  const put = async (next: Discount[]): Promise<string | null> => {
    try {
      const res = await fetch('/api/admin/discounts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(next) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return res.status === 400 && data.error ? data.error : 'No se pudo guardar. Revisá tu conexión y probá de nuevo.'
      setList(next); return null
    } catch { return 'No se pudo guardar. Revisá tu conexión y probá de nuevo.' }
  }

  const openNew = () => { setModal('new'); setEditId(null); setCode(''); setPercent('10'); setExpires(''); setActive(true); setFormError('') }
  const openEdit = (d: Discount) => { setModal('edit'); setEditId(d.id); setCode(d.code); setPercent(String(d.percent)); setExpires(d.expiresAt || ''); setActive(d.active); setFormError('') }
  const close = () => { setModal(null); setEditId(null); setFormError('') }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!list) return
    const c = code.trim().toUpperCase().replace(/\s/g, '')
    const pct = Number(percent)
    if (!c) return setFormError('Escribí el código que va a usar el cliente (ej: CHILLA15).')
    if (!/^[A-Z0-9_-]+$/.test(c)) return setFormError('El código solo puede tener letras, números, guiones o guion bajo.')
    if (!pct || pct < 1 || pct > 100) return setFormError('El porcentaje tiene que estar entre 1 y 100.')
    if (list.some(d => d.code.toUpperCase() === c && d.id !== editId)) return setFormError(`Ya existe el código ${c}. Elegí otro nombre.`)
    setBusy(true); setFormError('')
    const item: Discount = { id: editId ?? uid(), code: c, percent: pct, active, expiresAt: expires || undefined }
    const next = modal === 'edit' ? list.map(d => (d.id === editId ? { ...d, ...item } : d)) : [...list, item]
    const err = await put(next)
    setBusy(false)
    if (err) return setFormError(err)
    setMsg(modal === 'edit' ? 'Descuento actualizado.' : `Descuento ${c} creado.`); close()
  }

  const toggle = async (d: Discount) => {
    if (!list) return
    setError(null)
    const err = await put(list.map(x => (x.id === d.id ? { ...x, active: !x.active } : x)))
    if (err) setError(err); else setMsg(d.active ? `${d.code} pausado: ya no se puede usar.` : `${d.code} activado.`)
  }
  const doDelete = async () => {
    if (!list || !toDelete) return
    setBusy(true); setError(null)
    const err = await put(list.filter(x => x.id !== toDelete.id))
    setBusy(false)
    if (err) setError(err); else setMsg(`${toDelete.code} se eliminó.`)
    setToDelete(null)
  }
  const copy = async (c: string) => { try { await navigator.clipboard.writeText(c); setMsg(`Código ${c} copiado.`) } catch { setError('No se pudo copiar. Seleccionalo y copialo a mano.') } }

  const usable = list?.filter(d => isDiscountUsable(d)).length ?? 0

  return (
    <>
      <AdminHeader title="Descuentos" subtitle={list ? `${usable} activos de ${list.length}` : 'Cargando…'}>
        <button className="a-btn" onClick={openNew} disabled={!list}><Plus size={16} /> Nuevo descuento</button>
      </AdminHeader>
      <p className="a-note">El cliente escribe el código en el pedido y se descuenta ese porcentaje del precio en pesos.</p>

      {msg && <div className="a-alert ok" role="status"><Check size={18} /><div><b>{msg}</b></div></div>}
      {error && <ErrorAlert title="No se pudo completar la acción" message={error} />}
      {loadError && <ErrorAlert title="No se pudieron cargar los descuentos" message="Revisá tu conexión y probá de nuevo."><button className="a-btn-outline a-btn-sm" onClick={reload}>Reintentar</button></ErrorAlert>}

      <div className="a-table-wrap">
        <div className="a-table-scroll">
          <table className="a-table stack">
            <thead><tr>{['Código', 'Descuento', 'Vence', 'Estado', 'Acciones'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {(list ?? []).map(d => {
                const ok = isDiscountUsable(d)
                return (
                  <tr key={d.id} className={ok ? '' : 'dim'}>
                    <td data-label="Código">
                      <span className="a-code">{d.code}</span>
                      <button type="button" className="a-icon-btn sm" onClick={() => copy(d.code)} title="Copiar código" aria-label={`Copiar ${d.code}`}><Copy size={14} /></button>
                    </td>
                    <td data-label="Descuento" className="strong">{d.percent}% OFF</td>
                    <td data-label="Vence">{fmtDate(d.expiresAt)}</td>
                    <td data-label="Estado"><span className={`a-badge${ok ? '' : d.active ? ' bad' : ' off'}`}>{ok ? 'Activo' : d.active ? 'Vencido' : 'Pausado'}</span></td>
                    <td data-label="Acciones">
                      <div className="a-acts">
                        <button type="button" className="a-act" onClick={() => openEdit(d)}><Pencil size={15} /> Editar</button>
                        <button type="button" className="a-act" onClick={() => toggle(d)}>{d.active ? <><Pause size={15} /> Pausar</> : <><Play size={15} /> Activar</>}</button>
                        <button type="button" className="a-act danger" onClick={() => setToDelete(d)}><Trash2 size={15} /> Eliminar</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {list && list.length === 0 && <tr><td colSpan={5} className="a-empty">Todavía no hay códigos. <button type="button" className="a-link" onClick={openNew}>Creá el primero</button></td></tr>}
              {!list && !loadError && <tr><td colSpan={5} className="a-empty">Cargando…</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="a-modal-back">
          <form className="a-modal" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="dsc-t">
            <div className="a-modal-head">
              <h2 id="dsc-t">{modal === 'new' ? 'Nuevo descuento' : 'Editar descuento'}</h2>
              <button type="button" className="a-modal-x" onClick={close} aria-label="Cerrar"><X size={22} /></button>
            </div>
            {formError && <ErrorAlert title="Revisá este dato" message={formError} />}
            <div className="a-form-grid">
              <div className="a-field full"><label htmlFor="d-code">Código</label>
                <input id="d-code" className="a-input" value={code} autoFocus placeholder="CHILLA15" style={{ textTransform: 'uppercase', fontWeight: 800, letterSpacing: '.5px' }}
                  onChange={e => { setCode(e.target.value.toUpperCase().replace(/\s/g, '')); setFormError('') }} />
              </div>
              <div className="a-field"><label htmlFor="d-pct">Porcentaje de descuento</label>
                <input id="d-pct" className="a-input" inputMode="numeric" value={percent} onChange={e => setPercent(e.target.value.replace(/\D/g, '').slice(0, 3))} />
              </div>
              <div className="a-field"><label htmlFor="d-exp">Vence (opcional)</label>
                <input id="d-exp" type="date" className="a-input" value={expires} onChange={e => setExpires(e.target.value)} />
              </div>
              <label className="a-field a-switch-row full"><span><b>Código activo</b><small>Si lo apagás, no se puede usar pero queda guardado.</small></span>
                <input type="checkbox" className="a-switch" checked={active} onChange={e => setActive(e.target.checked)} />
              </label>
            </div>
            <div className="a-modal-actions">
              <button type="button" className="a-btn-outline" onClick={close}>Cancelar</button>
              <button type="submit" className="a-btn" disabled={busy}><Check size={16} /> {busy ? 'Guardando…' : modal === 'new' ? 'Crear descuento' : 'Guardar'}</button>
            </div>
          </form>
        </div>
      )}

      {toDelete && (
        <div className="a-modal-back" onClick={() => !busy && setToDelete(null)}>
          <div className="a-modal small" role="dialog" aria-modal="true" aria-labelledby="ddel-t" onClick={e => e.stopPropagation()}>
            <h2 id="ddel-t" className="a-confirm-t">¿Eliminar el código {toDelete.code}?</h2>
            <p className="a-confirm-p">Deja de funcionar y no se puede recuperar. Si solo querés frenarlo un tiempo, usá <b>Pausar</b>.</p>
            <div className="a-modal-actions">
              <button className="a-btn-outline" onClick={() => setToDelete(null)} disabled={busy}>Cancelar</button>
              <button className="a-btn a-btn-danger" onClick={doDelete} disabled={busy}><Trash2 size={16} /> {busy ? 'Eliminando…' : 'Sí, eliminar'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
