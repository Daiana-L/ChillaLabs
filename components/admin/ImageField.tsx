'use client'
import { useState } from 'react'
import { Upload, X } from 'lucide-react'

export default function ImageField({ label, value, onChange }: { label: string; value?: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const upload = async (file?: File) => {
    if (!file) return
    setError(''); setUploading(true)
    try {
      const body = new FormData(); body.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body, credentials: 'include' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'No se pudo subir la imagen')
      onChange(data.url)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo subir la imagen')
    } finally { setUploading(false) }
  }

  return (
    <div className="ed-field">
      <label>{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div className="ed-thumb">{value ? <img src={value} alt="" /> : null}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <label className="ed-btn" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
              <Upload size={14} /> {uploading ? 'Subiendo...' : value ? 'Cambiar' : 'Elegir archivo'}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" style={{ display: 'none' }} disabled={uploading}
                onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            {value && <button type="button" className="ed-btn ghost" onClick={() => onChange('')}><X size={14} /> Quitar</button>}
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>PNG, JPG, WEBP o GIF · máx. 4 MB</span>
          {error && <span style={{ fontSize: '0.75rem', color: '#C0392B', fontWeight: 700 }}>{error}</span>}
        </div>
      </div>
    </div>
  )
}
