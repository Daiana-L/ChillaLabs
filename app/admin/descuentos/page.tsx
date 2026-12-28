'use client'
import { useEffect, useState } from 'react'
import { Trash2, Check } from 'lucide-react'
import { Discount, uid, isDiscountUsable } from '@/lib/site'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'
import SaveError from '@/components/admin/SaveError'

type FormError = { title: string; message: string; help?: string }

export default function AdminDescuentosPage() {
  const [list, setList] = useState<Discount[] | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [ok, setOk] = useState(false)

  // Formulario "Nuevo descuento"
  const [creating, setCreating] = useState(false)
  const [code, setCode] = useState('')
  const [percent, setPercent] = useState('10')
  const [formError, setFormError] = useState<FormError | null>(null)
  const [busy, setBusy] = useState(false)

  const reload = () => fetch('/api/admin/discounts', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(d => { if (Array.isArray(d)) setList(d) })
  useEffect(() => { reload() }, [])
  if (!list) return <div style={{ color: 'var(--text-light)' }}>Cargando...</div>

  const edit = (next: Discount[]) => { setList(next); setDirty(true); setOk(false); setSaveError(null) }
  const set = (id: string, patch: Partial<Discount>) => edit(list.map(d => (d.id === id ? { ...d, ...patch } : d)))

  const put = async (next: Discount[]) => {
    const res = await fetch('/api/admin/discounts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(next) })
    const data = await res.json().catch(() => ({}))
    return { res, data }
  }

  const save = async () => {
    setSaving(true); setSaveError(null); setOk(false)
    try {
      const { res, data } = await put(list)
      if (res.status === 401) return
      if (!res.ok) throw new Error(res.status === 400 ? data.error : '')
      setDirty(false); setOk(true)
      reload()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : '')
    } finally { setSaving(false) }
  }

  const discard = () => { setDirty(false); setSaveError(null); reload() }

  const openForm = () => { setCreating(true); setCode(''); setPercent('10'); setFormError(null) }

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    const c = code.trim().toUpperCase().replace(/\s/g, '')
    const pct = Number(percent)
    if (!c) { setFormError({ title: 'Código inválido', message: 'Escribí un código para el descuento.', help: 'Falta el código' }); return }
    if (!/^[A-Z0-9_-]+$/.test(c)) { setFormError({ title: 'Código inválido', message: 'Usá solo letras, números, guiones o guion bajo.', help: 'Caracteres no permitidos' }); return }
    if (!pct || pct < 1 || pct > 100) { setFormError({ title: 'Porcentaje inválido', message: 'El porcentaje tiene que estar entre 1 y 100.' }); return }
    if (list.some(d => d.code.toUpperCase() === c)) {
      setFormError({ title: 'Ese código ya existe', message: `Ya hay un descuento llamado ${c}. Elegí otro nombre.`, help: 'Ya está en uso' }); return
    }
    setBusy(true); setFormError(null)
    try {
      const { res, data } = await put([...list, { id: uid(), code: c, percent: pct, active: true }])
      if (res.status === 401) return
      if (res.status === 400 && /repetid/i.test(data.error || '')) {
        setFormError({ title: 'Ese código ya existe', message: `Ya hay un descuento llamado ${c}. Elegí otro nombre.`, help: 'Ya está en uso' }); return
      }
      if (!res.ok) { setFormError({ title: 'No se pudo crear', message: data.error || 'Hubo un error de conexión con el servidor. Probá de nuevo.' }); return }
      setCreating(false); setDirty(false); setOk(true)
      await reload()
    } catch {
      setFormError({ title: 'No se pudo crear', message: 'Hubo un error de conexión con el servidor. Probá de nuevo.' })
    } finally { setBusy(false) }
  }

  const codeBad = !!formError?.help

  if (creating) {
    return (
      <>
        <AdminHeader title="Nuevo descuento" subtitle="Creá un código para tus clientes" />
        <form className="a-card a-form-card" onSubmit={create}>
          {formError && <ErrorAlert title={formError.title} message={formError.message} />}
          <div className="a-field">
            <label htmlFor="d-code">Código</label>
            <input id="d-code" className={`a-input${codeBad ? ' err' : ''}`} value={code} autoFocus placeholder="CHILLA15" aria-invalid={codeBad}
              style={{ textTransform: 'uppercase' }} onChange={e => { setCode(e.target.value.toUpperCase().replace(/\s/g, '')); setFormError(null) }} />
            {formError?.help && <span className="a-help err">{formError.help}</span>}
          </div>
          <div className="a-field">
            <label htmlFor="d-pct">Porcentaje de descuento</label>
            <input id="d-pct" className="a-input" inputMode="numeric" value={percent} onChange={e => setPercent(e.target.value.replace(/\D/g, '').slice(0, 3))} />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            <button type="submit" className="a-btn" disabled={busy}>{busy ? 'Creando...' : 'Crear descuento'}</button>
            <button type="button" className="a-btn-outline" onClick={() => setCreating(false)}>Cancelar</button>
          </div>
        </form>
      </>
    )
  }

  return (
    <>
      <AdminHeader title="Descuentos" subtitle="Códigos que se aplican al precio en pesos">
        {dirty && <button className="a-btn-outline" onClick={discard}>Descartar</button>}
        {dirty && <button className="a-btn" onClick={save} disabled={saving}>{saving ? 'Guardando...' : 'Guardar cambios'}</button>}
        <button className="a-btn" onClick={openForm}>Nuevo descuento</button>
      </AdminHeader>

      {saveError !== null && <SaveError message={saveError || undefined} retrying={saving} onRetry={save} onDiscard={discard} />}
      {ok && <div className="a-alert ok" role="status"><Check size={18} /><div><b>Descuentos guardados</b></div></div>}

      <div className="a-table-wrap">
        <div className="a-table-scroll">
          <table className="a-table" style={{ minWidth: 720 }}>
            <thead>
              <tr>{['Código', '% de descuento', 'Vence (opcional)', 'Estado', ''].map(h => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {list.map(d => {
                const usable = isDiscountUsable(d)
                return (
                  <tr key={d.id}>
                    <td><input className="a-input" style={{ textTransform: 'uppercase', fontWeight: 800, minWidth: 140 }} value={d.code} placeholder="CODIGO15" aria-label="Código" onChange={e => set(d.id, { code: e.target.value.toUpperCase().replace(/\s/g, '') })} /></td>
                    <td style={{ width: 130 }}><input className="a-input" inputMode="numeric" aria-label="Porcentaje" value={d.percent} onChange={e => set(d.id, { percent: Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 0) })} /></td>
                    <td style={{ width: 190 }}><input className="a-input" type="date" aria-label="Vence" value={d.expiresAt || ''} onChange={e => set(d.id, { expiresAt: e.target.value })} /></td>
                    <td style={{ width: 190 }}>
                      <label className="ed-check" style={{ gap: 10 }}>
                        <input type="checkbox" checked={d.active} aria-label="Activo" onChange={e => set(d.id, { active: e.target.checked })} />
                        <span className={`a-badge${usable ? '' : d.active ? ' bad' : ' off'}`}>{usable ? 'Activo' : d.active ? 'Vencido' : 'Pausado'}</span>
                      </label>
                    </td>
                    <td style={{ width: 56 }}><button type="button" className="a-icon-btn danger" aria-label={`Borrar ${d.code || 'descuento'}`} onClick={() => edit(list.filter(x => x.id !== d.id))}><Trash2 size={15} /></button></td>
                  </tr>
                )
              })}
              {list.length === 0 && <tr><td colSpan={5} className="a-empty">No hay códigos. Creá el primero con “Nuevo descuento”.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
