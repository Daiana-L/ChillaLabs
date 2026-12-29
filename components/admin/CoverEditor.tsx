'use client'
import { useEffect, useRef, useState } from 'react'
import { X, Check, RotateCcw, ZoomIn, ZoomOut, Monitor, Smartphone } from 'lucide-react'
import { CoverFrame, DEFAULT_FRAME, FRAME_MAX_ZOOM, frameStyle } from '@/lib/coverFrame'

interface Props {
  src: string
  frame?: CoverFrame
  bg?: string
  onApply: (frame: CoverFrame) => void
  onClose: () => void
}

// Formas reales de la tarjeta en la tienda (ancho / alto de la foto).
const FORMATS = {
  web: { label: 'Escritorio', ratio: 250 / 205, Icon: Monitor },
  mobile: { label: 'Celular', ratio: 1 / 1.05, Icon: Smartphone },
} as const
type Fmt = keyof typeof FORMATS
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

/** Editor de portada: arrastrá la foto y acercala hasta que quede como querés ver la tarjeta. */
export default function CoverEditor({ src, frame, bg, onApply, onClose }: Props) {
  const [f, setF] = useState<CoverFrame>(frame ?? DEFAULT_FRAME)
  const [fmt, setFmt] = useState<Fmt>('web')
  const box = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const drag = useRef<{ px: number; py: number; f: CoverFrame } | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Cuánto se corre el punto de enfoque por cada píxel que movés la foto (depende del zoom y de cuánto "sobra" de foto).
  const pxPerPercent = (axis: 'x' | 'y', z: number) => {
    const b = box.current, i = img.current
    if (!b || !i || !i.naturalWidth) return 0
    const bw = b.clientWidth, bh = b.clientHeight
    const s = Math.max(bw / i.naturalWidth, bh / i.naturalHeight)           // escala "cover"
    const W = i.naturalWidth * s, H = i.naturalHeight * s
    return axis === 'x' ? (z * W - bw) / 100 : (z * H - bh) / 100
  }

  const move = (dx: number, dy: number, base: CoverFrame) => {
    const kx = pxPerPercent('x', base.z), ky = pxPerPercent('y', base.z)
    setF({ ...base, x: kx > 0.001 ? clamp(base.x - dx / kx, 0, 100) : base.x, y: ky > 0.001 ? clamp(base.y - dy / ky, 0, 100) : base.y })
  }

  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { px: e.clientX, py: e.clientY, f }
    setDragging(true)
  }
  const moveP = (e: React.PointerEvent) => { if (drag.current) move(e.clientX - drag.current.px, e.clientY - drag.current.py, drag.current.f) }
  const up = () => { drag.current = null; setDragging(false) }
  const key = (e: React.KeyboardEvent) => {
    const st = 12
    const d: Record<string, [number, number]> = { ArrowLeft: [st, 0], ArrowRight: [-st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }
    if (d[e.key]) { e.preventDefault(); move(d[e.key][0], d[e.key][1], f) }
  }
  const zoom = (z: number) => setF(p => ({ ...p, z: clamp(z, 1, FRAME_MAX_ZOOM) }))

  const { ratio } = FORMATS[fmt]
  return (
    <div className="a-modal-back top" onClick={onClose}>
      <div className="a-modal a-cover" role="dialog" aria-modal="true" aria-labelledby="cov-t" onClick={e => e.stopPropagation()}>
        <div className="a-modal-head">
          <h2 id="cov-t">Encuadrar portada</h2>
          <button type="button" className="a-modal-x" onClick={onClose} aria-label="Cerrar"><X size={22} /></button>
        </div>
        <p className="a-cover-help">Arrastrá la foto para moverla y usá el zoom para acercarla. Es <b>lo que se ve en las tarjetas del catálogo</b>.</p>

        <div className="a-cover-tabs" role="tablist" aria-label="Formato de la tarjeta">
          {(Object.keys(FORMATS) as Fmt[]).map(k => {
            const { label, Icon } = FORMATS[k]
            return <button key={k} type="button" role="tab" aria-selected={fmt === k} className={fmt === k ? 'on' : ''} onClick={() => setFmt(k)}><Icon size={15} /> {label}</button>
          })}
        </div>

        <div className="a-cover-stage">
          <div ref={box} className={`a-cover-box${dragging ? ' grabbing' : ''}`} style={{ aspectRatio: String(ratio), background: bg }}
            tabIndex={0} role="img" aria-label="Foto de portada: arrastrala o usá las flechas del teclado para moverla"
            onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
            <img ref={img} src={src} alt="" draggable={false} style={frameStyle(f)} />
            <span className="a-cover-grid" aria-hidden />
          </div>
        </div>

        <div className="a-cover-zoom">
          <button type="button" onClick={() => zoom(f.z - 0.2)} aria-label="Alejar" disabled={f.z <= 1}><ZoomOut size={18} /></button>
          <input type="range" min={1} max={FRAME_MAX_ZOOM} step={0.01} value={f.z} onChange={e => zoom(+e.target.value)} aria-label="Zoom" />
          <button type="button" onClick={() => zoom(f.z + 0.2)} aria-label="Acercar" disabled={f.z >= FRAME_MAX_ZOOM}><ZoomIn size={18} /></button>
          <span className="a-cover-pct">{Math.round(f.z * 100)}%</span>
        </div>

        <div className="a-modal-actions">
          <button type="button" className="a-btn-outline" onClick={() => setF(DEFAULT_FRAME)}><RotateCcw size={15} /> Restablecer</button>
          <button type="button" className="a-btn-outline" onClick={onClose}>Cancelar</button>
          <button type="button" className="a-btn" onClick={() => onApply(f)}><Check size={16} /> Listo</button>
        </div>
      </div>
    </div>
  )
}
