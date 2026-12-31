'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowUp, ArrowDown, Trash2, Eye, EyeOff, ChevronDown, ChevronRight, Plus, Save, ExternalLink, Check as CheckIcon } from 'lucide-react'
import {
  SiteContent, Section, SECTION_LABELS, ICON_NAMES, IconName, newSection, uid,
} from '@/lib/site'
import ImageField from '@/components/admin/ImageField'
import { cuotasOf } from '@/lib/cuotas'
import { seriesOf, slugify } from '@/lib/series'
import type { Product } from '@/types'
import { DEFAULT_HERO_PROMO, HeroPromo, DEFAULT_HERO_SOCIAL, HeroSocial } from '@/lib/site'
import { formatARS } from '@/lib/format'
import ButtonsEditor from '@/components/admin/ButtonsEditor'
import AdminHeader from '@/components/admin/AdminHeader'
import SaveError from '@/components/admin/SaveError'

const Text = ({ label, value, onChange, area = false, ph }: { label: string; value?: string; onChange: (v: string) => void; area?: boolean; ph?: string }) => (
  <div className="ed-field">
    <label>{label}</label>
    {area
      ? <textarea className="form-input" rows={4} value={value || ''} placeholder={ph} onChange={e => onChange(e.target.value)} />
      : <input className="form-input" value={value || ''} placeholder={ph} onChange={e => onChange(e.target.value)} />}
  </div>
)
const Check = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <label className="ed-check"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /> {label}</label>
)

/** Tasa de Nave: se tipea como texto (para poder escribir "12,") y se guarda como número. */
function RateField({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [txt, setTxt] = useState(String(value).replace('.', ','))
  return (
    <div className="ed-field">
      <label>Tasa total que te descuenta Nave (%)</label>
      <input className="form-input" inputMode="decimal" value={txt} placeholder="12,78"
        onChange={e => { const t = e.target.value.replace(/[^0-9.,]/g, ''); setTxt(t); const n = parseFloat(t.replace(',', '.')); onChange(Number.isFinite(n) ? n : 0) }} />
    </div>
  )
}

function Reorder({ i, n, list, set }: { i: number; n: number; list: unknown[]; set: (a: unknown[]) => void }) {
  const swap = (d: number) => { const a = [...list]; [a[i], a[i + d]] = [a[i + d], a[i]]; set(a) }
  return (
    <span>
      <button type="button" className="ed-icon" disabled={i === 0} onClick={() => swap(-1)}><ArrowUp size={14} /></button>
      <button type="button" className="ed-icon" disabled={i === n - 1} onClick={() => swap(1)}><ArrowDown size={14} /></button>
      <button type="button" className="ed-icon danger" onClick={() => set(list.filter((_, k) => k !== i))}><Trash2 size={14} /></button>
    </span>
  )
}

interface FigOption { id: number; name: string; series: string; image?: string; cuotas?: boolean }

/** Elegir a mano qué figuras salen en una sección y en qué orden. */
function FigurePicker({ value, options, onChange }: { value: number[]; options: FigOption[]; onChange: (v: number[]) => void }) {
  const [q, setQ] = useState('')
  const byId = new Map(options.map(o => [o.id, o]))
  const chosen = value.map(id => byId.get(id)).filter((o): o is FigOption => !!o)
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const term = norm(q.trim())
  // las más nuevas primero, así la que acabás de cargar aparece arriba
  const avail = [...options].reverse().filter(o => !value.includes(o.id) && (!term || norm(o.name + ' ' + o.series).includes(term)))
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= value.length) return; const n = [...value]; [n[i], n[j]] = [n[j], n[i]]; onChange(n) }
  return (
    <div className="ed-field a-fp">
      <label>Figuras que se muestran (opcional)</label>
      {chosen.length > 0 ? (
        <ol className="a-fp-list">
          {chosen.map((o, i) => (
            <li key={o.id}>
              <span className="a-fp-n">{i + 1}</span>
              <span className="a-fp-name">{o.name}{o.series && <small>{o.series}</small>}</span>
              <button type="button" className="a-icon-btn sm" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
              <button type="button" className="a-icon-btn sm" aria-label="Bajar" disabled={i === chosen.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
              <button type="button" className="a-icon-btn sm" aria-label="Quitar" onClick={() => onChange(value.filter(x => x !== o.id))}><Trash2 size={14} /></button>
            </li>
          ))}
        </ol>
      ) : <p className="ed-hint">Sin elegir: se muestran las figuras según la categoría, la serie y la cantidad de abajo.</p>}
      <input className="form-input" value={q} placeholder="Buscar una figura para sumar…" onChange={e => setQ(e.target.value)} />
      <div className="a-fp-opts">
        {avail.slice(0, 40).map(o => (
          <button type="button" key={o.id} className="a-fp-opt" onClick={() => { onChange([...value, o.id]); setQ('') }}>
            <Plus size={14} aria-hidden /><span>{o.name}</span>{o.series && <small>{o.series}</small>}
          </button>
        ))}
        {avail.length === 0 && <p className="ed-hint">{options.length === 0 ? 'Cargando figuras…' : 'No hay más figuras que coincidan.'}</p>}
      </div>
      {value.length > 0 && <button type="button" className="a-link" onClick={() => onChange([])}>Quitar todas y volver al criterio automático</button>}
    </div>
  )
}

function SectionForm({ s, set }: { s: Section; set: (patch: Partial<Section>) => void }) {
  const p = set as (patch: Record<string, unknown>) => void
  // Series que ya existen en las figuras publicadas, para elegirlas de una lista.
  const [series, setSeries] = useState<string[]>([])
  const [figs, setFigs] = useState<FigOption[]>([])
  useEffect(() => {
    if (s.type !== 'products') return
    fetch('/api/products?fallback=1').then(r => (r.ok ? r.json() : null))
      .then(d => {
        const list: Product[] = d?.products ?? []
        setSeries(seriesOf(list).map(x => x.name))
        setFigs(list.map(x => ({ id: x.id, name: x.name, series: x.series || '', image: x.image, cuotas: !!x.cuotas })))
      }).catch(() => {})
  }, [s.type])
  switch (s.type) {
    case 'hero': return (<>
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Descripción" value={s.text} area onChange={v => p({ text: v })} />
      <ImageField label="Imagen (si no hay, usa la primera figura del catálogo)" value={s.image} onChange={v => p({ image: v })} />
      <ButtonsEditor value={s.buttons} onChange={v => p({ buttons: v })} />
      {(() => {
        const pr: HeroPromo = s.promo ?? DEFAULT_HERO_PROMO
        const setPr = (patch: Partial<HeroPromo>) => p({ promo: { ...pr, ...patch } })
        return (
          <div className="ed-sub">
            <div className="ed-sub-head"><strong>Segundo banner (rota con la portada)</strong></div>
            <Check label="Mostrar el segundo banner de pagos" value={pr.enabled} onChange={v => setPr({ enabled: v })} />
            {pr.enabled && (<>
              <Text label="Texto chico de arriba" value={pr.eyebrow} onChange={v => setPr({ eyebrow: v })} />
              <Text label="Título (una línea nueva = segunda línea de color)" value={pr.title} area onChange={v => setPr({ title: v })} />
              <Text label="Descripción (**así** se pone en negrita)" value={pr.text} area onChange={v => setPr({ text: v })} />
              {pr.options.map((o, i) => (
                <div className="ed-row" key={i}>
                  <input className="form-input" value={o.title} placeholder="Título" onChange={e => setPr({ options: pr.options.map((x, k) => k === i ? { ...x, title: e.target.value } : x) })} />
                  <input className="form-input" value={o.text} placeholder="Texto" onChange={e => setPr({ options: pr.options.map((x, k) => k === i ? { ...x, text: e.target.value } : x) })} />
                </div>
              ))}
              <div className="ed-field"><label>Datos destacados (debajo de los botones, solo en escritorio)</label>
                {(pr.points ?? []).map((h, i) => (
                  <div className="ed-row" key={i}>
                    <input className="form-input" value={h.title} placeholder="Título" onChange={e => setPr({ points: (pr.points ?? []).map((x, k) => k === i ? { ...x, title: e.target.value } : x) })} />
                    <input className="form-input" value={h.text} placeholder="Texto" onChange={e => setPr({ points: (pr.points ?? []).map((x, k) => k === i ? { ...x, text: e.target.value } : x) })} />
                  </div>
                ))}
              </div>
              <p className="ed-hint">La tarjeta de «3 cuotas» solo aparece si el pago en 3 cuotas está activado (pestaña «Logo y textos»).</p>
              <ButtonsEditor value={pr.buttons} onChange={v => setPr({ buttons: v })} />
            </>)}
          </div>
        )
      })()}
      {(() => {
        const so: HeroSocial = s.social ?? DEFAULT_HERO_SOCIAL
        const setSo = (patch: Partial<HeroSocial>) => p({ social: { ...so, ...patch } })
        return (
          <div className="ed-sub">
            <div className="ed-sub-head"><strong>Tercer banner: Instagram (rota con la portada)</strong></div>
            <Check label="Mostrar el banner de Instagram" value={so.enabled} onChange={v => setSo({ enabled: v })} />
            {so.enabled && (<>
              <Text label="Texto chico de arriba" value={so.eyebrow} onChange={v => setSo({ eyebrow: v })} />
              <Text label="Título (una línea nueva = segunda línea de color)" value={so.title} area onChange={v => setSo({ title: v })} />
              <Text label="Descripción" value={so.text} area onChange={v => setSo({ text: v })} />
              <ImageField label="Foto (por defecto, la de Dai)" value={so.image} onChange={v => setSo({ image: v })} />
              <div className="ed-row">
                <Text label="Usuario" value={so.handle} onChange={v => setSo({ handle: v })} />
                <Text label="Texto del botón" value={so.buttonLabel} onChange={v => setSo({ buttonLabel: v })} />
              </div>
              <Text label="Enlace de Instagram" value={so.url} onChange={v => setSo({ url: v })} />
              <Text label="Puntos destacados (uno por línea, solo en escritorio)" value={so.points.join('\n')} area onChange={v => setSo({ points: v.split('\n') })} />
            </>)}
          </div>
        )
      })()}
      <div className="ed-field"><label>Datos destacados (debajo de los botones)</label>
        {s.highlights.map((h, i) => (
          <div className="ed-row" key={i}>
            <input className="form-input" value={h.title} placeholder="Título" onChange={e => p({ highlights: s.highlights.map((x, k) => k === i ? { ...x, title: e.target.value } : x) })} />
            <input className="form-input" value={h.text} placeholder="Texto" onChange={e => p({ highlights: s.highlights.map((x, k) => k === i ? { ...x, text: e.target.value } : x) })} />
            <button type="button" className="ed-btn ghost danger" onClick={() => p({ highlights: s.highlights.filter((_, k) => k !== i) })}><Trash2 size={13} /></button>
          </div>
        ))}
        <button type="button" className="ed-btn" style={{ width: 'fit-content' }} onClick={() => p({ highlights: [...s.highlights, { title: '', text: '' }] })}><Plus size={14} /> Agregar dato</button>
      </div>
    </>)
    case 'banner': return (<>
      <ImageField label="Imagen de fondo" value={s.image} onChange={v => p({ image: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Texto" value={s.text} area onChange={v => p({ text: v })} />
      <div className="ed-field"><label>Alineación del texto</label>
        <select className="form-input" value={s.align} onChange={e => p({ align: e.target.value })}>
          <option value="left">A la izquierda</option><option value="center">Centrado</option>
        </select>
      </div>
      <ButtonsEditor value={s.buttons} onChange={v => p({ buttons: v })} />
    </>)
    case 'carousel': return (<>
      <Check label="Pasar las diapositivas automáticamente" value={s.autoplay} onChange={v => p({ autoplay: v })} />
      {s.slides.map((sl, i) => {
        const setSl = (patch: Record<string, unknown>) => p({ slides: s.slides.map((x, k) => k === i ? { ...x, ...patch } : x) })
        return (
          <div className="ed-sub" key={sl.id}>
            <div className="ed-sub-head">
              <strong>Diapositiva {i + 1}</strong>
              <Reorder i={i} n={s.slides.length} list={s.slides} set={a => p({ slides: a })} />
            </div>
            <ImageField label="Imagen" value={sl.image} onChange={v => setSl({ image: v })} />
            <Text label="Título" value={sl.title} onChange={v => setSl({ title: v })} />
            <Text label="Texto" value={sl.text} onChange={v => setSl({ text: v })} />
            <ButtonsEditor value={sl.buttons} onChange={v => setSl({ buttons: v })} />
          </div>
        )
      })}
      <button type="button" className="ed-btn" style={{ width: 'fit-content' }} onClick={() => p({ slides: [...s.slides, { id: uid(), title: '', text: '', buttons: [] }] })}><Plus size={14} /> Agregar diapositiva</button>
    </>)
    case 'imageText': return (<>
      <ImageField label="Foto" value={s.image} onChange={v => p({ image: v })} />
      <div className="ed-field"><label>Posición de la foto</label>
        <select className="form-input" value={s.imageSide} onChange={e => p({ imageSide: e.target.value })}>
          <option value="left">A la izquierda</option><option value="right">A la derecha</option>
        </select>
      </div>
      <Check label="Fondo lila suave" value={s.tinted} onChange={v => p({ tinted: v })} />
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Texto" value={s.text} area onChange={v => p({ text: v })} />
      <ButtonsEditor value={s.buttons} onChange={v => p({ buttons: v })} />
    </>)
    case 'products': return (<>
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Subtítulo" value={s.subtitle} onChange={v => p({ subtitle: v })} />
      <FigurePicker value={s.productIds ?? []} options={s.variant === 'cuotas' ? figs.filter(o => o.cuotas) : figs} onChange={v => p({ productIds: v })} />
      {s.variant === 'cuotas' && <p className="ed-hint">Acá solo aparecen las figuras que marcaste «en 3 cuotas» en Productos.</p>}
      {(s.productIds ?? []).length > 0
        ? <p className="ed-hint">Con figuras elegidas se muestran todas (hasta 12), en este orden. La cantidad, la categoría y la serie de abajo no se usan.</p>
        : <>
            <div className="ed-field"><label>Cantidad de figuras a mostrar</label>
              <select className="form-input" value={s.limit} onChange={e => p({ limit: Number(e.target.value) })}>
                {[2, 3, 4, 6, 8, 12].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <Check label="Mostrar primero las últimas que cargué" value={!!s.newestFirst} onChange={v => p({ newestFirst: v })} />
          </>}
      <div className="ed-field"><label>Estilo</label>
        <select className="form-input" value={s.variant || 'default'} onChange={e => p({ variant: e.target.value as 'default' | 'shelf' | 'cuotas' })}>
          <option value="default">Clásico (título centrado)</option>
          <option value="shelf">Vitrina (dentro de una tarjeta, con “Ver todos”)</option>
          <option value="cuotas">3 cuotas con tarjeta (muestra el valor de cada cuota)</option>
        </select>
      </div>
      {s.variant === 'shelf' && (
        <div className="ed-field"><label>Encabezado de la vitrina</label>
          <select className="form-input" value={s.align || 'left'} onChange={e => p({ align: e.target.value as 'left' | 'right' })}>
            <option value="left">Alineado a la izquierda</option>
            <option value="right">Alineado a la derecha</option>
          </select>
        </div>
      )}
      <Text label="Solo de la categoría (opcional)" value={s.category || ''} onChange={v => p({ category: v })} />
      <div className="ed-field"><label>Solo de una serie o juego (opcional)</label>
        <input className="form-input" list={`series-${s.id}`} value={s.series || ''} placeholder="Ej: Hollow Knight" onChange={e => p({ series: e.target.value })} />
        <datalist id={`series-${s.id}`}>{series.map(n => <option key={n} value={n} />)}</datalist>
      </div>
      {s.series?.trim() && (series.some(n => slugify(n) === slugify(s.series as string))
        ? <p className="ed-hint">Esta serie tiene su propia página: <b>/serie/{slugify(s.series)}</b>. Podés usarla en el botón «Ver todos» (tipo enlace).</p>
        : <p className="ed-hint">Todavía no hay figuras publicadas de esa serie, así que la sección quedará vacía y no se va a mostrar.</p>)}
      <ButtonsEditor value={s.buttons} onChange={v => p({ buttons: v })} />
      <p className="ed-hint">Muestra las primeras figuras que cargaste en Productos. Podés filtrar por categoría (por ejemplo “Videojuegos”), por serie (por ejemplo “Hollow Knight”) o por las dos.</p>
    </>)
    case 'reviews': return (<>
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Subtítulo" value={s.subtitle} onChange={v => p({ subtitle: v })} />
      <div className="ed-field"><label>Cantidad de opiniones a mostrar</label>
        <select className="form-input" value={s.limit} onChange={e => p({ limit: Number(e.target.value) })}>
          {[3, 4, 6, 9, 12].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <ButtonsEditor value={s.buttons} onChange={v => p({ buttons: v })} />
      <p className="ed-hint">Muestra las opiniones más nuevas que aprobaste. Mientras no haya ninguna aprobada, la sección no se ve. Las aprobás en <Link href="/admin/resenas" className="a-link">Reseñas</Link>.</p>
    </>)
    case 'steps': return (<>
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Subtítulo" value={s.subtitle} onChange={v => p({ subtitle: v })} />
      <Check label="Fondo lila suave" value={s.tinted} onChange={v => p({ tinted: v })} />
      {s.items.map((it, i) => {
        const setIt = (patch: Record<string, unknown>) => p({ items: s.items.map((x, k) => k === i ? { ...x, ...patch } : x) })
        return (
          <div className="ed-sub" key={i}>
            <div className="ed-sub-head">
              <strong>Tarjeta {i + 1}</strong>
              <Reorder i={i} n={s.items.length} list={s.items} set={a => p({ items: a })} />
            </div>
            <div className="ed-row">
              <div className="ed-field"><label>Ícono</label>
                <select className="form-input" value={it.icon} onChange={e => setIt({ icon: e.target.value as IconName })}>
                  {ICON_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <Text label="Título" value={it.title} onChange={v => setIt({ title: v })} />
            </div>
            <Text label="Texto" value={it.text} area onChange={v => setIt({ text: v })} />
          </div>
        )
      })}
      <button type="button" className="ed-btn" style={{ width: 'fit-content' }} onClick={() => p({ items: [...s.items, { icon: 'star', title: '', text: '' }] })}><Plus size={14} /> Agregar tarjeta</button>
    </>)
    case 'gallery': return (<>
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Subtítulo" value={s.subtitle} onChange={v => p({ subtitle: v })} />
      <p className="ed-hint">Collage sin recortes: cada foto conserva su proporción (mejor si son verticales). Conviene cargar 6 o 7 fotos; en el celular se muestran las primeras 6.</p>
      {s.items.map((it, i) => {
        const setIt = (patch: Record<string, unknown>) => p({ items: s.items.map((x, k) => k === i ? { ...x, ...patch } : x) })
        return (
          <div className="ed-sub" key={it.id}>
            <div className="ed-sub-head">
              <strong>Foto {i + 1}</strong>
              <Reorder i={i} n={s.items.length} list={s.items} set={a => p({ items: a })} />
            </div>
            <ImageField label="Foto del pedido" value={it.image} onChange={v => setIt({ image: v })} />
            <Text label="Descripción corta (opcional)" value={it.caption} onChange={v => setIt({ caption: v })} />
          </div>
        )
      })}
      <button type="button" className="ed-btn" style={{ width: 'fit-content' }} onClick={() => p({ items: [...s.items, { id: uid(), caption: '' }] })}><Plus size={14} /> Agregar foto</button>
      <ButtonsEditor value={s.buttons} onChange={v => p({ buttons: v })} />
    </>)
    case 'instagram': return (<>
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Descripción" value={s.text} area onChange={v => p({ text: v })} />
      <ImageField label="Foto" value={s.image} onChange={v => p({ image: v })} />
      <Text label="Usuario (como se muestra)" value={s.handle} onChange={v => p({ handle: v })} />
      <Text label="Link de Instagram" value={s.url} onChange={v => p({ url: v })} />
      <Text label="Texto del botón" value={s.buttonLabel} onChange={v => p({ buttonLabel: v })} />
      {s.points.map((t, i) => (
        <Text key={i} label={`Punto ${i + 1}`} value={t} onChange={v => p({ points: s.points.map((x, k) => k === i ? v : x) })} />
      ))}
    </>)
    case 'cta': return (<>
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Texto" value={s.text} area onChange={v => p({ text: v })} />
      <ButtonsEditor value={s.buttons} onChange={v => p({ buttons: v })} />
    </>)
    case 'text': return (<>
      <Text label="Texto chico de arriba" value={s.eyebrow} onChange={v => p({ eyebrow: v })} />
      <Text label="Título" value={s.title} onChange={v => p({ title: v })} />
      <Text label="Texto" value={s.text} area onChange={v => p({ text: v })} />
      <Check label="Centrar el texto" value={s.center} onChange={v => p({ center: v })} />
    </>)
  }
}

type Tab = 'banner' | 'logo' | 'botones' | 'carrusel' | 'fotos' | 'otras'
const TABS: { id: Tab; label: string }[] = [
  { id: 'banner', label: 'Banner principal' },
  { id: 'logo', label: 'Logo' },
  { id: 'botones', label: 'Botones' },
  { id: 'carrusel', label: 'Carrusel' },
  { id: 'fotos', label: 'Secciones foto + texto' },
  { id: 'otras', label: 'Otras secciones' },
]
const tabOf = (t: Section['type']): Tab =>
  t === 'hero' || t === 'banner' ? 'banner' : t === 'carousel' ? 'carrusel' : t === 'imageText' || t === 'gallery' || t === 'instagram' ? 'fotos' : 'otras'

function BannerPreview({ s }: { s?: Section }) {
  const title = s && 'title' in s && s.title ? s.title : 'Figuras únicas en resina'
  const btn = s && 'buttons' in s && s.buttons[0]?.label ? s.buttons[0].label : 'Ver el catálogo'
  const img = s && 'image' in s ? s.image : undefined
  return (
    <div className={`a-preview${img ? ' has-img' : ''}`} style={img ? { backgroundImage: `url(${img})` } : undefined} aria-label="Vista previa del banner">
      <div>
        <h3>{title}</h3>
        <span className="pb">{btn}</span>
      </div>
      {!img && (
        <div className="a-preview-art" aria-hidden="true">
          <img className="e1" src="/brand/admin/prev-ellipse-1.svg" alt="" />
          <img className="e2" src="/brand/admin/prev-ellipse-2.png" alt="" />
          <img className="e3" src="/brand/admin/prev-ellipse-3.svg" alt="" />
          <img className="masc" src="/brand/mascota-mark.png" alt="" />
          <img className="cu cu1" src="/brand/admin/prev-cubo-1.svg" alt="" />
          <img className="cu cu2" src="/brand/admin/prev-cubo-2.svg" alt="" />
          <img className="cu cu3" src="/brand/admin/prev-cubo-3.svg" alt="" />
        </div>
      )}
    </div>
  )
}

export default function AdminWebPage() {
  const [content, setContent] = useState<SiteContent | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [adding, setAdding] = useState<Section['type']>('banner')
  const router = useRouter()
  const sp = useSearchParams()
  const tab: Tab = TABS.find(t => t.id === sp.get('tab'))?.id ?? 'banner'
  const setTab = (t: Tab) => router.replace(t === 'banner' ? '/admin/web' : `/admin/web?tab=${t}`, { scroll: false })

  const load = () => fetch('/api/admin/site', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(c => { if (c) setContent(c) })
  useEffect(() => { load() }, [])
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  if (!content) return <div style={{ color: 'var(--text-light)' }}>Cargando...</div>

  const edit = (fn: (c: SiteContent) => SiteContent) => { setContent(c => (c ? fn(c) : c)); setDirty(true); setSaved(false); setSaveError(null) }
  const setSettings = (patch: Partial<SiteContent['settings']>) => edit(c => ({ ...c, settings: { ...c.settings, ...patch } }))
  const patchSection = (id: string, patch: Partial<Section>) =>
    edit(c => ({ ...c, home: c.home.map(s => (s.id === id ? ({ ...s, ...patch } as Section) : s)) }))
  const move = (i: number, d: number) => edit(c => { const a = [...c.home]; [a[i], a[i + d]] = [a[i + d], a[i]]; return { ...c, home: a } })

  const save = async () => {
    setSaving(true); setSaveError(null); setSaved(false)
    try {
      const res = await fetch('/api/admin/site', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(content) })
      if (res.status === 401) return
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(res.status === 400 ? data.error : '')
      setDirty(false); setSaved(true)
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : '')
    } finally { setSaving(false) }
  }
  const discard = () => { setDirty(false); setSaveError(null); setSaved(false); load() }

  const title = (s: Section) => ('title' in s && s.title) || (s.type === 'carousel' ? `${s.slides.length} diapositivas` : '(sin título)')
  const ann = content.settings.announcement
  const cu = content.settings.cuotas
  const cuEj = cuotasOf(225000, cu.rate)
  const count = (t: Tab) => content.home.filter(s => tabOf(s.type) === t).length
  const withButtons = content.home.filter(s => 'buttons' in s)

  const renderSection = (s: Section) => {
    const i = content.home.findIndex(x => x.id === s.id)
    return (
      <div className={`ed-section${s.visible ? '' : ' hidden'}`} key={s.id}>
        <div className="ed-section-head" onClick={() => setOpen(open === s.id ? null : s.id)}>
          {open === s.id ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="ed-type">{SECTION_LABELS[s.type]}{!s.visible && ' · oculta'}</div>
            <div className="ed-title">{title(s)}</div>
          </div>
          <span onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: '0.15rem' }}>
            <button type="button" className="ed-icon" title={s.visible ? 'Ocultar' : 'Mostrar'} onClick={() => patchSection(s.id, { visible: !s.visible })}>{s.visible ? <Eye size={15} /> : <EyeOff size={15} />}</button>
            <button type="button" className="ed-icon" title="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
            <button type="button" className="ed-icon" title="Bajar" disabled={i === content.home.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
            <button type="button" className="ed-icon danger" title="Eliminar" onClick={() => { if (confirm('¿Eliminar esta sección?')) edit(c => ({ ...c, home: c.home.filter(x => x.id !== s.id) })) }}><Trash2 size={15} /></button>
          </span>
        </div>
        {open === s.id && <div className="ed-section-body"><SectionForm s={s} set={patch => patchSection(s.id, patch)} /></div>}
      </div>
    )
  }

  const sectionsOf = (t: Tab) => content.home.filter(s => tabOf(s.type) === t)
  const heading = TABS.find(t => t.id === tab)!.label

  return (
    <>
      <AdminHeader title="Editar la web" subtitle="Todo lo que se ve en la página de inicio. Los cambios se publican al tocar «Guardar cambios».">
        <Link href="/" target="_blank" className="a-btn-outline a-btn-sm"><ExternalLink size={14} /> Ver sitio</Link>
        {dirty && <button className="a-btn-outline a-btn-sm" onClick={discard}>Descartar</button>}
        <button className="a-btn" onClick={save} disabled={saving || !dirty}>{saving ? 'Guardando...' : 'Guardar cambios'}</button>
      </AdminHeader>

      {saveError !== null && <SaveError message={saveError || undefined} retrying={saving} onRetry={save} onDiscard={discard} />}
      {saved && <div className="a-alert ok" role="status"><CheckIcon size={18} /><div><b>Cambios guardados</b><p>Ya se ven en la web.</p></div></div>}

      <div className="a-cols">
        <div className="a-menu" role="navigation" aria-label="Qué querés editar">
          {TABS.map(t => (
            <button key={t.id} type="button" className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'true' : undefined}>
              {t.label}
              {['banner', 'carrusel', 'fotos', 'otras'].includes(t.id) && <span className="n">{count(t.id)}</span>}
            </button>
          ))}
        </div>

        <div className="a-editor">
          <div className="a-card">
            <h2>{heading}</h2>

            {tab === 'banner' && <BannerPreview s={sectionsOf('banner')[0]} />}

            {tab === 'logo' && (<>
              <ImageField label="Logo" value={content.settings.logoUrl} onChange={v => setSettings({ logoUrl: v })} />
              <Text label="Nombre junto al logo" value={content.settings.siteName} onChange={v => setSettings({ siteName: v })} />
              <Text label="Texto del pie de página" value={content.settings.footerText} area onChange={v => setSettings({ footerText: v })} />
              <div className="ed-sub">
                <Check label="Mostrar barra de anuncio arriba de todo" value={ann.enabled} onChange={v => setSettings({ announcement: { ...ann, enabled: v } })} />
                <div className="ed-row">
                  <Text label="Texto del anuncio" value={ann.text} ph="Ej: Pedidos abiertos para enero" onChange={v => setSettings({ announcement: { ...ann, text: v } })} />
                  <Text label="Enlace (opcional)" value={ann.href} ph="/catalogo" onChange={v => setSettings({ announcement: { ...ann, href: v } })} />
                </div>
              </div>
              <div className="ed-sub">
                <Check label="Ofrecer pago completo en 3 cuotas con tarjeta de crédito Visa / Mastercard (Nave)" value={cu.enabled} onChange={v => setSettings({ cuotas: { ...cu, enabled: v } })} />
                <RateField value={cu.rate} onChange={n => setSettings({ cuotas: { ...cu, rate: n } })} />
                <p className="ed-hint">Se suma al precio para que a vos te llegue completo: precio ÷ (1 − tasa). Ejemplo con esta tasa: una figura de {formatARS(225000)} se cobra {cuEj ? `${formatARS(cuEj.total)} (3 cuotas de ${formatARS(cuEj.each)})` : '—'}.</p>
              </div>
            </>)}

            {tab === 'botones' && (withButtons.length === 0
              ? <p className="ed-hint">Ninguna sección tiene botones todavía.</p>
              : withButtons.map(s => (
                <div className="ed-sub" key={s.id}>
                  <div className="ed-sub-head"><strong>{SECTION_LABELS[s.type]} · {title(s)}</strong></div>
                  <ButtonsEditor value={(s as Section & { buttons: import('@/lib/site').ActionButton[] }).buttons} onChange={v => patchSection(s.id, { buttons: v } as Partial<Section>)} label="Botones de la sección" />
                </div>
              )))}

            {(tab === 'banner' || tab === 'carrusel' || tab === 'fotos' || tab === 'otras') && (<>
              {sectionsOf(tab).length === 0 && <p className="ed-hint">Todavía no hay secciones de este tipo. Agregá una abajo.</p>}
              {sectionsOf(tab).map(renderSection)}
            </>)}
          </div>

          <div className="a-card">
            <h2>Agregar sección</h2>
            <div className="ed-add" style={{ marginTop: 0 }}>
              <select className="form-input" style={{ maxWidth: 280 }} value={adding} onChange={e => setAdding(e.target.value as Section['type'])} aria-label="Tipo de sección">
                {(Object.keys(SECTION_LABELS) as Section['type'][]).map(t => <option key={t} value={t}>{SECTION_LABELS[t]}</option>)}
              </select>
              <button type="button" className="a-btn a-btn-sm"
                onClick={() => { const s = newSection(adding); edit(c => ({ ...c, home: [...c.home, s] })); setOpen(s.id); setTab(tabOf(s.type)) }}>
                <Plus size={16} /> Agregar sección
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
