'use client'
import { useState, useEffect, useRef } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export const STATUS_LABELS: Record<string, string> = {
  pending:    'Pendiente',
  paid:       'Pagado',
  elaborando: 'Elaborando',
  en_camino:  'En camino',
  delivered:  'Entregado',
  cancelled:  'Cancelado',
}

export const STATUS_COLORS: Record<string, { bg: string; color: string; dot: string }> = {
  pending:    { bg: '#FFF6DC', color: '#8A6200',  dot: '#8A6200' },
  paid:       { bg: '#D5F2E3', color: '#2A8A50',  dot: '#2A8A50' },
  elaborando: { bg: '#F5EBFD', color: '#635081',  dot: '#9880BB' },
  en_camino:  { bg: '#E3F4FB', color: '#0A5A9C',  dot: '#2980B9' },
  delivered:  { bg: '#D5F2E3', color: '#2A8A50',  dot: '#2A8A50' },
  cancelled:  { bg: '#FCEBEC', color: '#C0404A',  dot: '#C0404A' },
}

export default function AdminStatusSelector({
  status, onChange
}: { status: string; onChange: (s: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const sc = STATUS_COLORS[status] || STATUS_COLORS.pending
  const label = STATUS_LABELS[status] || status

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="a-status">
      <button type="button" className="a-status-btn" onClick={() => setOpen(o => !o)} style={{ background: sc.bg, color: sc.color }} aria-haspopup="listbox" aria-expanded={open}>
        <i style={{ background: sc.dot }} />
        {label}
        <ChevronDown size={12} />
      </button>

      {open && (
        <div className="a-status-menu" role="listbox">
          {Object.entries(STATUS_LABELS).map(([v, l]) => {
            const c = STATUS_COLORS[v]
            const isActive = v === status
            return (
              <button key={v} type="button" role="option" aria-selected={isActive}
                onClick={() => { onChange(v); setOpen(false) }}
                style={isActive ? { background: c.bg, color: c.color } : undefined}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: c.dot, flexShrink: 0 }} />
                  {l}
                </span>
                {isActive && <Check size={13} />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
