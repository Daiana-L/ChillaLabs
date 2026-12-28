'use client'
import { useEffect, useState } from 'react'
import type { GalleryItem } from '@/lib/site'

// Collage sin huecos ni recortes: en cada fila todas las fotos comparten alto y
// el ancho de cada una es proporcional a su relación de aspecto.
function split(n: number, perRow: number): number[] {
  const rows = Math.max(1, Math.ceil(n / perRow))
  const base = Math.floor(n / rows), extra = n % rows
  return Array.from({ length: rows }, (_, i) => (i < rows - extra ? base : base + 1))
}

export default function GalleryCollage({ items }: { items: GalleryItem[] }) {
  const [mobile, setMobile] = useState(false)
  const [measured, setMeasured] = useState<Record<string, number>>({})

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)')
    const on = () => setMobile(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const list = items.filter(it => it.image).slice(0, mobile ? 6 : 8)
  const ratioOf = (it: GalleryItem) => it.ratio || measured[it.id] || 0.75
  const sizes = split(list.length, mobile ? 3 : 4)
  let at = 0
  return (
    <div className="s-collage">
      {sizes.map((size, r) => {
        const row = list.slice(at, at + size); at += size
        const sum = row.reduce((t, it) => t + ratioOf(it), 0)
        return (
          <div className="s-collage-row" key={r} style={{ aspectRatio: String(sum) }}>
            {row.map(it => (
              <div className="s-collage-tile" key={it.id} style={{ flex: `${ratioOf(it)} 1 0` }}>
                <img
                  src={it.image} alt={it.caption || 'Figura hecha a pedido'} loading="lazy"
                  onLoad={e => {
                    const im = e.currentTarget
                    if (!it.ratio && im.naturalHeight) setMeasured(m => ({ ...m, [it.id]: im.naturalWidth / im.naturalHeight }))
                  }}
                />
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}
