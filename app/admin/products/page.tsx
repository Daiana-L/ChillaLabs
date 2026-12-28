'use client'
import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X, Check, Upload } from 'lucide-react'
import AdminHeader from '@/components/admin/AdminHeader'
import { getAllProducts, addProduct, updateProduct, deleteProduct } from '@/lib/adminProducts'
import { Product } from '@/types'

const EMPTY: Omit<Product, 'id'> = {
  name: '', series: '', price: 0, type: 'stock', category: 'Anime',
  size: '', bg: '#F0E6FF', image: '', desc: '', wait: '',
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [modal, setModal] = useState<'new' | 'edit' | null>(null)
  const [form, setForm] = useState<Omit<Product, 'id'>>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [priceText, setPriceText] = useState('')
  const [uploadError, setUploadError] = useState('')

  const load = () => getAllProducts().then(setProducts)
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('nuevo') === '1') { setForm(EMPTY); setPriceText(''); setModal('new') }
  }, [])

  const openNew = () => { setForm(EMPTY); setPriceText(''); setModal('new') }
  const openEdit = (p: Product) => {
    setEditId(p.id)
    setPriceText(String(p.price))
    setForm({ name: p.name, series: p.series, price: p.price, type: p.type, category: p.category, size: p.size, bg: p.bg, image: p.image || '', desc: p.desc || '', wait: p.wait || '' })
    setModal('edit')
  }
  const closeModal = () => { setModal(null); setEditId(null); setForm(EMPTY); setUploadError('') }

  const handleSave = async () => {
    if (!form.name || !form.price) return
    setSaving(true)
    if (modal === 'new') await addProduct(form)
    else if (modal === 'edit' && editId !== null) await updateProduct({ ...form, id: editId })
    await load(); closeModal(); setSaving(false)
  }

  const handleUpload = async (file: File | undefined) => {
    if (!file) return
    setUploadError('')
    setUploading(true)
    try {
      const body = new FormData()
      body.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body, credentials: 'include' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'No se pudo subir la imagen')
      setForm(f => ({ ...f, image: data.url }))
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'No se pudo subir la imagen')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: number) => {
    await deleteProduct(id); setConfirmDelete(null); load()
  }

  const field = (key: keyof typeof form, label: string, type = 'text', opts?: string[]) => (
    <div className="a-field">
      <label>{label}</label>
      {opts ? (
        <select className="form-input" value={form[key] as string} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}>
          {opts.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input
          className="form-input"
          type={type}
          value={form[key] as string | number}
          onChange={e => setForm(f => ({ ...f, [key]: type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value }))}
          placeholder={label}
        />
      )}
    </div>
  )

  return (
    <>
      <AdminHeader title="Figuras" subtitle={`${products.length} figuras en total`}>
        <button className="a-btn" onClick={openNew}><Plus size={16} /> Nueva figura</button>
      </AdminHeader>

      <div className="a-table-wrap">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr>
                {['Figura', 'Serie', 'Precio (USD)', 'Categoría', 'Tamaño', 'Acciones'].map(h => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="a-cell">
                      {p.image && <img className="a-thumb" src={p.image} alt={p.name} style={{ background: p.bg }} />}
                      <span className="strong" style={{ color: 'var(--deep)', fontWeight: 800 }}>{p.name}</span>
                    </div>
                  </td>
                  <td>{p.series}</td>
                  <td className="strong">US$ {p.price.toFixed(2)}</td>
                  <td>{p.category}</td>
                  <td>{p.size}</td>
                  <td>
                    <div className="a-row-actions">
                      <button className="a-icon-btn" onClick={() => openEdit(p)} aria-label={`Editar ${p.name}`}><Pencil size={14} /></button>
                      {confirmDelete === p.id ? (
                        <>
                          <button className="a-icon-btn danger solid" onClick={() => handleDelete(p.id)} aria-label="Confirmar borrado"><Check size={14} /></button>
                          <button className="a-icon-btn" onClick={() => setConfirmDelete(null)} aria-label="Cancelar"><X size={14} /></button>
                        </>
                      ) : (
                        <button className="a-icon-btn danger" onClick={() => setConfirmDelete(p.id)} aria-label={`Borrar ${p.name}`}><Trash2 size={14} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && <tr><td colSpan={6} className="a-empty">Todavía no hay figuras.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="a-modal-back">
          <div className="a-modal">
            <div className="a-modal-head">
              <h2>{modal === 'new' ? 'Nueva figura' : 'Editar figura'}</h2>
              <button className="a-modal-x" onClick={closeModal} aria-label="Cerrar"><X size={20} /></button>
            </div>
            <div className="a-form-grid">
              {field('name', 'Nombre')}
              {field('series', 'Serie / Franquicia')}
              <div className="a-field">
                <label>Precio (USD)</label>
                <input
                  className="form-input"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={priceText}
                  placeholder="Ej: 24.99"
                  onChange={e => {
                    const v = e.target.value.replace(',', '.')
                    if (!/^\d*\.?\d{0,2}$/.test(v)) return
                    setPriceText(v)
                    setForm(f => ({ ...f, price: parseFloat(v) || 0 }))
                  }}
                />
              </div>
              {field('size', 'Tamaño')}
              {field('category', 'Categoría', 'text', ['Anime', 'Videojuegos', 'Originales'])}
              {field('bg', 'Color de fondo (hex)')}
              <div className="a-field full">
                <label>Imagen</label>
                <div className="a-img-row">
                  <div className="a-img-box" style={{ background: form.bg }}>
                    {form.image && <img src={form.image} alt="" />}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label className="a-btn-outline a-btn-sm" style={{ cursor: uploading ? 'wait' : 'pointer', width: 'fit-content' }}>
                      <Upload size={14} /> {uploading ? 'Subiendo...' : form.image ? 'Cambiar imagen' : 'Elegir archivo'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        disabled={uploading}
                        style={{ display: 'none' }}
                        onChange={e => { handleUpload(e.target.files?.[0]); e.target.value = '' }}
                      />
                    </label>
                    <span className="a-help">PNG, JPG, WEBP o GIF · máx. 4 MB</span>
                    {uploadError && <span className="a-help err" style={{ fontWeight: 700 }}>{uploadError}</span>}
                  </div>
                </div>
              </div>
              {field('wait', 'Plazo estimado (ej: 3–4 semanas)')}
              <div className="full">
                {field('desc', 'Descripción')}
              </div>
            </div>
            <div className="a-modal-actions">
              <button onClick={closeModal} className="a-btn-outline">Cancelar</button>
              <button onClick={handleSave} disabled={saving || uploading} className="a-btn">
                <Check size={16} /> {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
