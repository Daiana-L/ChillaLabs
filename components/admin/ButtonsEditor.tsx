'use client'
import { Plus, Trash2 } from 'lucide-react'
import { ActionButton, newButton } from '@/lib/site'

export default function ButtonsEditor({ value, onChange, label = 'Botones' }: { value: ActionButton[]; onChange: (v: ActionButton[]) => void; label?: string }) {
  const set = (i: number, patch: Partial<ActionButton>) => onChange(value.map((b, k) => (k === i ? { ...b, ...patch } : b)))
  return (
    <div className="ed-field">
      <label>{label}</label>
      {value.map((b, i) => (
        <div className="ed-sub" key={i}>
          <div className="ed-row">
            <div className="ed-field"><label>Texto del botón</label><input className="form-input" value={b.label} onChange={e => set(i, { label: e.target.value })} /></div>
            <div className="ed-field"><label>Estilo</label>
              <select className="form-input" value={b.style} onChange={e => set(i, { style: e.target.value as ActionButton['style'] })}>
                <option value="primary">Violeta (principal)</option>
                <option value="outline">Borde (secundario)</option>
                <option value="whatsapp">Verde WhatsApp</option>
                <option value="light">Blanco (sobre imágenes)</option>
              </select>
            </div>
          </div>
          <div className="ed-row">
            <div className="ed-field"><label>Qué hace</label>
              <select className="form-input" value={b.kind} onChange={e => set(i, { kind: e.target.value as ActionButton['kind'] })}>
                <option value="link">Ir a una página o enlace</option>
                <option value="whatsapp">Abrir WhatsApp</option>
              </select>
            </div>
            {b.kind === 'link'
              ? <div className="ed-field"><label>Enlace</label><input className="form-input" value={b.href || ''} placeholder="/catalogo o https://..." onChange={e => set(i, { href: e.target.value })} /></div>
              : <div className="ed-field"><label>Mensaje (opcional)</label><input className="form-input" value={b.message || ''} placeholder="Hola! Quiero encargar..." onChange={e => set(i, { message: e.target.value })} /></div>}
          </div>
          <button type="button" className="ed-btn ghost danger" style={{ width: 'fit-content' }} onClick={() => onChange(value.filter((_, k) => k !== i))}><Trash2 size={13} /> Quitar botón</button>
        </div>
      ))}
      <button type="button" className="ed-btn" style={{ width: 'fit-content' }} onClick={() => onChange([...value, newButton()])}><Plus size={14} /> Agregar botón</button>
    </div>
  )
}
