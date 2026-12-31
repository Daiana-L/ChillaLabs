'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Pencil, Trash2, X, Check, Upload, Eye, EyeOff, Copy, Search, Star, ChevronLeft, ChevronRight, Crop, Sparkles } from 'lucide-react'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'
import CoverEditor from '@/components/admin/CoverEditor'
import { splitFrame, withFrame, frameStyle } from '@/lib/coverFrame'
import { getAllProducts, addProduct, updateProduct, deleteProduct, setProductActive } from '@/lib/adminProducts'
import { formatARS, formatUSD } from '@/lib/format'
import { MAX_IMAGES } from '@/lib/productImages'
import { customBg, AUTO_BG_PICKER, BG_PRESETS } from '@/lib/productBg'
import { compressImage, MAX_RAW_BYTES } from '@/lib/compressImage'
import { cuotasOf } from '@/lib/cuotas'
import { descParagraphs, GOOGLE_MAX } from '@/lib/productDesc'
import { Product } from '@/types'

type Form = Omit<Product, 'id'>

const EMPTY: Form = {
  name: '', series: '', price: 0, type: 'preventa', category: 'Anime',
  size: '', bg: '', images: [], desc: '', wait: '3 a 4 semanas', stock: 0, active: true, cuotas: false, noSplit: false,
}
const CATEGORIES = ['Anime', 'Videojuegos', 'Originales']

type Vis = 'all' | 'on' | 'off'
type Sort = 'new' | 'name' | 'priceUp' | 'priceDown'

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [rate, setRate] = useState<number | null>(null)
  const [nave, setNave] = useState<{ enabled: boolean; rate: number } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // filtros
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [type, setType] = useState('')
  const [vis, setVis] = useState<Vis>('all')
  const [sort, setSort] = useState<Sort>('new')

  // formulario
  const [modal, setModal] = useState<'new' | 'edit' | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [priceText, setPriceText] = useState('')
  const [origText, setOrigText] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [describing, setDescribing] = useState(false)
  const [descError, setDescError] = useState('')
  const [formError, setFormError] = useState('')
  const [toDelete, setToDelete] = useState<Product | null>(null)
  const [busy, setBusy] = useState(false)

  const load = () => getAllProducts().then(setProducts)
  useEffect(() => {
    load()
    fetch('/api/admin/site', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(c => { if (c?.settings?.cuotas) setNave(c.settings.cuotas) }).catch(() => {})
    fetch('/api/admin/dolar', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(d => setRate(d?.rate ?? null)).catch(() => {})
    if (new URLSearchParams(window.location.search).get('nuevo') === '1') openNew()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t) }, [msg])

  const toForm = (p: Product): Form => ({
    name: p.name, series: p.series, price: p.price, originalPrice: p.originalPrice, type: p.type, category: p.category, size: p.size,
    bg: p.bg, images: p.images?.length ? p.images : p.image ? [p.image] : [], desc: p.desc || '', wait: p.wait || '', stock: p.stock || 0, active: p.active !== false, cuotas: !!p.cuotas, noSplit: !!p.noSplit,
  })
  const openNew = () => { setForm(EMPTY); setPriceText(''); setOrigText(''); setEditId(null); setFormError(''); setModal('new') }
  const openEdit = (p: Product) => { setEditId(p.id); setForm(toForm(p)); setPriceText(String(p.price)); setOrigText(p.originalPrice ? String(p.originalPrice) : ''); setFormError(''); setModal('edit') }
  const openCopy = (p: Product) => { setForm({ ...toForm(p), name: `${p.name} (copia)`, active: false }); setPriceText(String(p.price)); setOrigText(p.originalPrice ? String(p.originalPrice) : ''); setEditId(null); setFormError(''); setModal('new') }
  const closeModal = () => { setModal(null); setEditId(null); setForm(EMPTY); setFormError('') }

  const handleSave = async () => {
    if (!form.name.trim()) return setFormError('Escribí el nombre de la figura.')
    if (!form.series.trim()) return setFormError('Escribí la serie o franquicia (ej: Frieren).')
    if (!form.price) return setFormError('Poné el precio en dólares.')
    setSaving(true); setFormError('')
    try {
      if (modal === 'new') await addProduct(form)
      else if (editId !== null) await updateProduct({ ...form, id: editId })
      if (modal === 'edit' && editId !== null) {
        const before = products?.find(p => p.id === editId)
        if (before && (before.active !== false) !== (form.active !== false)) await setProductActive(editId, form.active !== false)
      }
      await load(); setMsg(modal === 'new' ? 'Figura creada.' : 'Cambios guardados.'); closeModal()
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'No se pudo guardar. Probá de nuevo.')
    } finally { setSaving(false) }
  }

  // Pide a la IA una descripción con el nombre, la serie y lo que ya escribiste (se usa como notas).
  const generateDesc = async () => {
    if (describing) return
    setDescError('')
    if (!form.name.trim()) { setDescError('Poné primero el nombre del personaje.'); return }
    setDescribing(true)
    try {
      const res = await fetch('/api/admin/describe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, series: form.series, category: form.category, size: form.size, notes: form.desc }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.description) { setDescError(data.error || 'No se pudo generar la descripción. Probá de nuevo.'); return }
      setForm(f => ({ ...f, desc: data.description }))
    } catch { setDescError('No se pudo conectar. Revisá tu conexión y probá de nuevo.') }
    finally { setDescribing(false) }
  }

  const handleUpload = async (files: FileList | null) => {
    const list = Array.from(files ?? [])
    if (!list.length) return
    const room = MAX_IMAGES - (form.images?.length ?? 0)
    if (room <= 0) return setFormError(`Podés subir hasta ${MAX_IMAGES} fotos por figura.`)
    setFormError(''); setUploading(true)
    const errors: string[] = []
    const added: string[] = []
    for (const file of list.slice(0, room)) {
      try {
        if (file.size > MAX_RAW_BYTES) throw new Error('pesa más de 25 MB')
        const body = new FormData(); body.append('file', await compressImage(file))
        const res = await fetch('/api/admin/upload', { method: 'POST', body, credentials: 'include' })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'No se pudo subir')
        added.push(data.url)
      } catch (e) { errors.push(`${file.name}: ${e instanceof Error ? e.message : 'no se pudo subir'}`) }
    }
    if (added.length) setForm(f => ({ ...f, images: [...(f.images ?? []), ...added] }))
    if (list.length > room) errors.push(`Solo entran ${MAX_IMAGES} fotos: se ignoraron ${list.length - room}.`)
    if (errors.length) setFormError(errors.join(' · '))
    setUploading(false)
  }
  const removeImage = (i: number) => setForm(f => ({ ...f, images: (f.images ?? []).filter((_, k) => k !== i) }))
  const moveImage = (from: number, to: number) => setForm(f => {
    const l = [...(f.images ?? [])]
    if (to < 0 || to >= l.length || from === to) return f
    const [x] = l.splice(from, 1); l.splice(to, 0, x)
    return { ...f, images: l }
  })
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [framing, setFraming] = useState(false)
  const dragFrom = useRef<number | null>(null)
  const makeMain = (i: number) => setForm(f => { const l = [...(f.images ?? [])]; const [x] = l.splice(i, 1); return { ...f, images: [x, ...l] } })

  const toggle = async (p: Product) => {
    const next = p.active === false
    setError(null)
    if (await setProductActive(p.id, next)) { setMsg(next ? `«${p.name}» ya se ve en la tienda.` : `«${p.name}» quedó oculta (no se ve en la tienda).`); load() }
    else setError('No se pudo cambiar la visibilidad. Revisá tu conexión y probá de nuevo.')
  }
  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(true); setError(null)
    if (await deleteProduct(toDelete.id)) { setMsg(`«${toDelete.name}» se eliminó.`); setToDelete(null); load() }
    else setError('No se pudo eliminar. Probá de nuevo.')
    setBusy(false)
  }

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    const out = (products ?? []).filter(p =>
      (!t || p.name.toLowerCase().includes(t) || p.series.toLowerCase().includes(t)) &&
      (!cat || p.category === cat) && (!type || p.type === type) &&
      (vis === 'all' || (vis === 'on') === (p.active !== false)))
    const by: Record<Sort, (a: Product, b: Product) => number> = {
      new: (a, b) => b.id - a.id, name: (a, b) => a.name.localeCompare(b.name),
      priceUp: (a, b) => a.price - b.price, priceDown: (a, b) => b.price - a.price,
    }
    return out.sort(by[sort])
  }, [products, q, cat, type, vis, sort])

  const total = products?.length ?? 0
  const hidden = products?.filter(p => p.active === false).length ?? 0
  const filtered = !!(q || cat || type || vis !== 'all')
  const clear = () => { setQ(''); setCat(''); setType(''); setVis('all') }

  return (
    <>
      <AdminHeader title="Figuras" subtitle={products ? `${total - hidden} publicadas${hidden ? ` · ${hidden} ocultas` : ''}` : 'Cargando…'}>
        <button className="a-btn" onClick={openNew}><Plus size={16} /> Nueva figura</button>
      </AdminHeader>

      {msg && <div className="a-alert ok" role="status"><Check size={18} /><div><b>{msg}</b></div></div>}
      {error && <ErrorAlert title="No se pudo completar la acción" message={error} />}

      <div className="a-toolbar">
        <label className="a-search"><Search size={17} />
          <input className="a-input" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por nombre o serie…" aria-label="Buscar figura" />
        </label>
        <select className="a-input a-select" value={cat} onChange={e => setCat(e.target.value)} aria-label="Categoría">
          <option value="">Todas las categorías</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="a-input a-select" value={type} onChange={e => setType(e.target.value)} aria-label="Tipo">
          <option value="">Todos los tipos</option><option value="preventa">A pedido</option><option value="stock">En stock</option>
        </select>
        <select className="a-input a-select" value={sort} onChange={e => setSort(e.target.value as Sort)} aria-label="Ordenar">
          <option value="new">Más nuevas primero</option><option value="name">Nombre A–Z</option>
          <option value="priceUp">Precio: menor a mayor</option><option value="priceDown">Precio: mayor a menor</option>
        </select>
      </div>
      <div className="a-seg" role="tablist" aria-label="Visibilidad">
        {([['all', 'Todas', total], ['on', 'Publicadas', total - hidden], ['off', 'Ocultas', hidden]] as [Vis, string, number][]).map(([k, label, n]) => (
          <button key={k} type="button" role="tab" aria-selected={vis === k} className={vis === k ? 'on' : ''} onClick={() => setVis(k)}>{label} <span>{n}</span></button>
        ))}
        {filtered && <button type="button" className="a-seg-clear" onClick={clear}><X size={14} /> Limpiar filtros</button>}
      </div>

      <div className="a-table-wrap">
        <div className="a-table-scroll">
          <table className="a-table stack">
            <thead>
              <tr>{['Figura', 'Categoría', 'Tipo', 'Precio', 'Estado', 'Acciones'].map(h => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {list.map(p => {
                const off = p.active === false
                return (
                  <tr key={p.id} className={off ? 'dim' : ''}>
                    <td data-label="Figura">
                      <div className="a-cell">
                        {p.image ? <img className="a-thumb lg" src={p.image} alt="" style={{ background: p.bg }} /> : <span className="a-thumb lg ph" style={{ background: p.bg }} />}
                        <span><strong className="a-name">{p.name}</strong><span className="sub">{p.series}{p.size ? ` · ${/^\d+$/.test(p.size) ? `${p.size} cm` : p.size}` : ''}</span></span>
                      </div>
                    </td>
                    <td data-label="Categoría">{p.category}</td>
                    <td data-label="Tipo"><span className={`a-badge plain${p.type === 'preventa' ? ' warn' : ''}`}>{p.type === 'preventa' ? 'A pedido' : `Stock · ${p.stock || 0}`}</span></td>
                    <td data-label="Precio" className="strong nowrap">{formatUSD(p.price)}{rate && <span className="sub">≈ {formatARS(p.price * rate)}</span>}</td>
                    <td data-label="Estado"><span className={`a-badge${off ? ' off' : ''}`}>{off ? 'Oculta' : 'Publicada'}</span></td>
                    <td data-label="Acciones">
                      <div className="a-acts">
                        <button type="button" className="a-act" onClick={() => openEdit(p)}><Pencil size={15} /> Editar</button>
                        <button type="button" className="a-act" onClick={() => toggle(p)}>{off ? <><Eye size={15} /> Mostrar</> : <><EyeOff size={15} /> Ocultar</>}</button>
                        <button type="button" className="a-act icon" onClick={() => openCopy(p)} title="Duplicar" aria-label={`Duplicar ${p.name}`}><Copy size={15} /></button>
                        <button type="button" className="a-act danger" onClick={() => setToDelete(p)}><Trash2 size={15} /> Eliminar</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {products && list.length === 0 && (
                <tr><td colSpan={6} className="a-empty">
                  {filtered ? <>No hay figuras con esos filtros. <button type="button" className="a-link" onClick={clear}>Limpiar filtros</button></> : <>Todavía no hay figuras. <button type="button" className="a-link" onClick={openNew}>Subí la primera</button></>}
                </td></tr>
              )}
              {!products && <tr><td colSpan={6} className="a-empty">Cargando…</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {toDelete && (
        <div className="a-modal-back" onClick={() => !busy && setToDelete(null)}>
          <div className="a-modal small" role="dialog" aria-modal="true" aria-labelledby="del-t" onClick={e => e.stopPropagation()}>
            <h2 id="del-t" className="a-confirm-t">¿Eliminar «{toDelete.name}»?</h2>
            <p className="a-confirm-p">Se borra para siempre y no se puede deshacer. Si solo querés que no se vea en la tienda, usá <b>Ocultar</b>.</p>
            <div className="a-modal-actions">
              <button className="a-btn-outline" onClick={() => setToDelete(null)} disabled={busy}>Cancelar</button>
              <button className="a-btn a-btn-danger" onClick={confirmDelete} disabled={busy}><Trash2 size={16} /> {busy ? 'Eliminando…' : 'Sí, eliminar'}</button>
            </div>
          </div>
        </div>
      )}

      {modal && (
        <div className="a-modal-back">
          <div className="a-modal" role="dialog" aria-modal="true" aria-labelledby="prod-t">
            <div className="a-modal-head">
              <h2 id="prod-t">{modal === 'new' ? 'Nueva figura' : 'Editar figura'}</h2>
              <button className="a-modal-x" onClick={closeModal} aria-label="Cerrar"><X size={22} /></button>
            </div>
            {formError && <ErrorAlert title="Revisá este dato" message={formError} />}
            <div className="a-form-grid">
              <div className="a-field"><label>Nombre</label><input className="a-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ej: Himmel" /></div>
              <div className="a-field"><label>Serie / franquicia</label><input className="a-input" value={form.series} onChange={e => setForm(f => ({ ...f, series: e.target.value }))} placeholder="Ej: Frieren" /></div>
              <div className="a-field">
                <label>Precio (USD)</label>
                <input className="a-input" inputMode="decimal" autoComplete="off" value={priceText} placeholder="Ej: 200"
                  onChange={e => { const v = e.target.value.replace(',', '.'); if (!/^\d*\.?\d{0,2}$/.test(v)) return; setPriceText(v); setForm(f => ({ ...f, price: parseFloat(v) || 0 })) }} />
                <span className="a-help">{rate && form.price ? `≈ ${formatARS(form.price * rate)} al dólar de hoy ($${Math.round(rate).toLocaleString('es-AR')})` : 'La tienda lo convierte a pesos con el dólar oficial.'}</span>
              </div>
              <div className="a-field">
                <label>Precio anterior (opcional)</label>
                <input className="a-input" inputMode="decimal" autoComplete="off" value={origText} placeholder="Para mostrarlo tachado"
                  onChange={e => { const v = e.target.value.replace(',', '.'); if (!/^\d*\.?\d{0,2}$/.test(v)) return; setOrigText(v); setForm(f => ({ ...f, originalPrice: parseFloat(v) || undefined })) }} />
              </div>
              <div className="a-field"><label>Categoría</label>
                <select className="a-input" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
              </div>
              <div className="a-field"><label>Tipo</label>
                <select className="a-input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as Product['type'] }))}>
                  <option value="preventa">A pedido</option><option value="stock">En stock (ya hecha)</option>
                </select>
              </div>
              <div className="a-field"><label>Tamaño (cm)</label><input className="a-input" value={form.size} onChange={e => setForm(f => ({ ...f, size: e.target.value }))} placeholder="Ej: 20" /></div>
              {form.type === 'stock'
                ? <div className="a-field"><label>Unidades en stock</label><input className="a-input" inputMode="numeric" value={form.stock ?? 0} onChange={e => setForm(f => ({ ...f, stock: Number(e.target.value.replace(/\D/g, '')) || 0 }))} /></div>
                : <div className="a-field"><label>Plazo estimado</label><input className="a-input" value={form.wait} onChange={e => setForm(f => ({ ...f, wait: e.target.value }))} placeholder="Ej: 3 a 4 semanas" /></div>}
              <div className="a-field full">
                <label>Fotos ({form.images?.length ?? 0} de {MAX_IMAGES})</label>
                <div className="a-gallery">
                  {(form.images ?? []).map((u, i, all) => (
                    <div className={`a-gal-item${i === 0 ? ' main' : ''}${dragIdx === i ? ' drag' : ''}`} key={u + i} style={{ background: customBg(form.bg) ?? 'var(--pale)' }}
                      draggable onDragStart={e => { dragFrom.current = i; setDragIdx(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)) }} onDragEnd={() => { dragFrom.current = null; setDragIdx(null) }}
                      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (dragFrom.current !== null) moveImage(dragFrom.current, i); dragFrom.current = null; setDragIdx(null) }}>
                      <img src={u} alt={`Foto ${i + 1}`} draggable={false} />
                      <span className="a-gal-tag">{i === 0 ? 'Principal' : i + 1}</span>
                      <div className="a-gal-top">
                        {i !== 0 && <button type="button" onClick={() => makeMain(i)} title="Usar como foto principal" aria-label={`Usar la foto ${i + 1} como principal`}><Star size={14} /></button>}
                        <button type="button" className="del" onClick={() => removeImage(i)} title="Quitar foto" aria-label={`Quitar la foto ${i + 1}`}><X size={14} /></button>
                      </div>
                      <div className="a-gal-move">
                        <button type="button" disabled={i === 0} onClick={() => moveImage(i, i - 1)} title="Mover antes" aria-label={`Mover la foto ${i + 1} una posición antes`}><ChevronLeft size={16} /></button>
                        <button type="button" disabled={i === all.length - 1} onClick={() => moveImage(i, i + 1)} title="Mover después" aria-label={`Mover la foto ${i + 1} una posición después`}><ChevronRight size={16} /></button>
                      </div>
                    </div>
                  ))}
                  {(form.images?.length ?? 0) < MAX_IMAGES && (
                    <label className={`a-gal-add${uploading ? ' busy' : ''}`}>
                      <Upload size={20} /><span>{uploading ? 'Subiendo…' : 'Agregar fotos'}</span>
                      <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading} style={{ display: 'none' }}
                        onChange={e => { handleUpload(e.target.files); e.target.value = '' }} />
                    </label>
                  )}
                </div>
                {(form.images?.length ?? 0) > 0 && (() => {
                  const cover = splitFrame(form.images![0])
                  return (
                    <div className="a-cover-row">
                      <div className="a-cover-thumbs" aria-hidden>
                        <div className="a-cover-thumb web" style={{ background: customBg(form.bg) ?? 'var(--pale)' }}><img src={cover.src} alt="" style={frameStyle(cover.frame)} /></div>
                        <div className="a-cover-thumb mob" style={{ background: customBg(form.bg) ?? 'var(--pale)' }}><img src={cover.src} alt="" style={frameStyle(cover.frame)} /></div>
                      </div>
                      <div className="a-cover-info">
                        <b>Portada del catálogo</b>
                        <span>{cover.frame ? 'Encuadre personalizado.' : 'Encuadre automático: si la foto se ve cortada o muy lejos, ajustala.'}</span>
                        <button type="button" className="a-btn-outline" onClick={() => setFraming(true)}><Crop size={15} /> Encuadrar portada</button>
                      </div>
                    </div>
                  )
                })()}
                <span className="a-help">Arrastrá las fotos o usá las flechas para ordenarlas · la primera es la que se ve en el catálogo · se optimizan solas para que pesen poco.</span>
              </div>
              <div className="a-field full">
                <div className="a-desc-head">
                  <label>Descripción</label>
                  <button type="button" className="a-btn-outline a-ai-btn" disabled={describing} onClick={generateDesc}>
                    <Sparkles size={15} /> {describing ? 'Escribiendo…' : form.desc?.trim() ? 'Mejorar con IA' : 'Generar con IA'}
                  </button>
                </div>
                <textarea className="a-input" rows={8} value={form.desc} onChange={e => { setForm(f => ({ ...f, desc: e.target.value })); if (descError) setDescError('') }} placeholder="Detalles de la figura, materiales, acabado…" />
                {descError && <span className="a-help" style={{ color: 'var(--a-error)' }} role="alert">{descError}</span>}
{(() => {
                  const g = descParagraphs(form.desc)[0]?.length ?? 0
                  return <span className={`a-help a-gcount${g > GOOGLE_MAX ? ' over' : ''}`}>
                    Texto para Google (primer párrafo): <b>{g}/{GOOGLE_MAX}</b> caracteres{g > GOOGLE_MAX ? ' · se va a cortar en Google, acortalo' : ''}. El resto de los párrafos cuenta sobre el personaje y se ve en la página de la figura.
                  </span>
                })()}
                <span className="a-help">La IA escribe los dos párrafos con el nombre, la serie y el tamaño. Si ya escribiste algo, lo toma como notas y lo reescribe. Revisá siempre el texto antes de guardar: puede equivocarse con personajes poco conocidos.</span>
              </div>
              <div className="a-field full"><label>Color de fondo de la foto</label>
                <div className="a-bg-row">
                  <button type="button" className={`a-bg-auto${customBg(form.bg) ? '' : ' on'}`} aria-pressed={!customBg(form.bg)} onClick={() => setForm(f => ({ ...f, bg: '' }))}>Automático</button>
                  {BG_PRESETS.map(c => (
                    <button key={c.color} type="button" className={`a-bg-sw${customBg(form.bg)?.toLowerCase() === c.color.toLowerCase() ? ' on' : ''}`} style={{ background: c.color }}
                      title={c.name} aria-label={`Fondo ${c.name}`} aria-pressed={customBg(form.bg)?.toLowerCase() === c.color.toLowerCase()} onClick={() => setForm(f => ({ ...f, bg: c.color }))} />
                  ))}
                  <input type="color" className="a-color" value={customBg(form.bg) ?? AUTO_BG_PICKER} onChange={e => setForm(f => ({ ...f, bg: e.target.value }))} aria-label="Elegir otro color de fondo" title="Otro color" />
                </div>
                <span className="a-help">Es el color que se ve <b>detrás de la figura</b> cuando la foto no ocupa todo el espacio (fotos verticales o con fondo transparente). En «Automático» se usa el degradado de la web.</span>
              </div>
              <label className="a-field a-switch-row"><span><b>Ofrecer en 3 cuotas con tarjeta</b>
                <small>{!nave?.enabled ? 'Las cuotas están apagadas en Web › Logo.' : rate && form.price ? (() => { const c = cuotasOf(form.price * rate, nave.rate); return c ? `Sale en la sección de cuotas del inicio: 3 de ${formatARS(c.each)} (total ${formatARS(c.total)}), con la tasa de Nave de ${String(nave.rate).replace('.', ',')} %.` : 'Revisá la tasa de Nave.' })() : 'Sale en la sección de cuotas del inicio, con el valor de cada cuota calculado con la tasa de Nave.'}</small></span>
                <input type="checkbox" className="a-switch" checked={!!form.cuotas} onChange={e => setForm(f => ({ ...f, cuotas: e.target.checked }))} />
              </label>
              <label className="a-field a-switch-row"><span><b>Ofrecer pago en 2 pagos (seña del 50 %)</b>
                <small>{form.noSplit ? 'Apagado: esta figura solo se ofrece pagándola completa' + (form.cuotas ? ' o en 3 cuotas con tarjeta.' : '.') : 'Prendido: se ofrece seña del 50 % y el resto al terminar. Apagalo para figuras en stock que se pagan completas.'}</small></span>
                <input type="checkbox" className="a-switch" checked={!form.noSplit} onChange={e => setForm(f => ({ ...f, noSplit: !e.target.checked }))} />
              </label>
              <label className="a-field a-switch-row"><span><b>Visible en la tienda</b><small>Si la apagás, queda guardada pero nadie la ve.</small></span>
                <input type="checkbox" className="a-switch" checked={form.active !== false} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
              </label>
            </div>
            {framing && form.images?.[0] && (
              <CoverEditor src={splitFrame(form.images[0]).src} frame={splitFrame(form.images[0]).frame} bg={form.bg}
                onClose={() => setFraming(false)}
                onApply={fr => { setForm(f => { const l = [...(f.images ?? [])]; if (l[0]) l[0] = withFrame(l[0], fr); return { ...f, images: l } }); setFraming(false) }} />
            )}
            <div className="a-modal-actions">
              <button onClick={closeModal} className="a-btn-outline">Cancelar</button>
              <button onClick={handleSave} disabled={saving || uploading} className="a-btn"><Check size={16} /> {saving ? 'Guardando…' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
