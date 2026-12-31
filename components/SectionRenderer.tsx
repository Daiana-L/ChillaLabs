'use client'
import { useEffect, useState } from 'react'
import GalleryCollage from './GalleryCollage'
import InstagramBlock from './InstagramBlock'
import {
  Box, Layers, SprayCan, Paintbrush, MessageCircle, Wallet, PackageCheck, Star, Heart, Truck,
  ShieldCheck, Sparkles, Clock, CheckCircle, ChevronLeft, ChevronRight,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Section, ActionButton as Btn, IconName, DEFAULT_HERO_PROMO, DEFAULT_HERO_SOCIAL } from '@/lib/site'
import { useStore } from '@/lib/StoreContext'
import ProductCard from './ProductCard'
import { SkeletonCards } from './Skeletons'
import ActionButton from './ActionButton'
import AutoScroll from './AutoScroll'
import { rich } from '@/lib/rich'
import { useSite } from '@/lib/SiteContext'
import { cuotasOf } from '@/lib/cuotas'
import { CreditCard as CardIcon, Package, QrCode, PiggyBank, Instagram as IgIcon } from 'lucide-react'
import { formatARS } from '@/lib/format'
import { frameStyle } from '@/lib/coverFrame'
import { customBg } from '@/lib/productBg'
import { inSerie } from '@/lib/series'
import type { PublicReview } from '@/lib/reviews'
import ProductImg from './ProductImg'

const ICONS: Record<IconName, LucideIcon> = {
  box: Box, layers: Layers, spray: SprayCan, brush: Paintbrush, message: MessageCircle, wallet: Wallet,
  package: PackageCheck, star: Star, heart: Heart, truck: Truck, shield: ShieldCheck, sparkles: Sparkles,
  clock: Clock, check: CheckCircle,
}

function Buttons({ list, large, center, light }: { list?: Btn[]; large?: boolean; center?: boolean; light?: boolean }) {
  if (!list?.length) return null
  return (
    <div className="s-hero-actions" style={center ? { justifyContent: 'center' } : undefined}>
      {list.map((b, i) => <ActionButton key={i} large={large} button={light && b.style === 'outline' ? { ...b, style: 'light' } : b} />)}
    </div>
  )
}

function Head({ eyebrow, title, subtitle, center }: { eyebrow?: string; title?: string; subtitle?: string; center?: boolean }) {
  if (!eyebrow && !title && !subtitle) return null
  return (
    <div className={`s-section-head${center ? ' s-head-center' : ''}`}>
      {eyebrow && <span className="s-eyebrow">{eyebrow}</span>}
      {title && <h2 className="s-h2">{title}</h2>}
      {subtitle && <p className="s-lead">{subtitle}</p>}
    </div>
  )
}

/** Portada con varios banners que rotan solos, con una transición que desliza (se frena con el mouse o el dedo, y no se anima si pediste menos movimiento). */
function HeroSlides({ slides }: { slides: React.ReactNode[] }) {
  const [st, setSt] = useState<{ idx: number; prev: number | null; dir: 1 | -1 }>({ idx: 0, prev: null, dir: 1 })
  const [paused, setPaused] = useState(false)
  const [touchX, setTouchX] = useState<number | null>(null)
  const n = slides.length
  const go = (to: number, dir?: 1 | -1) => setSt(s => {
    const idx = (to + n) % n
    return idx === s.idx ? s : { idx, prev: s.idx, dir: dir ?? (to > s.idx ? 1 : -1) }
  })
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => { if (!document.hidden) setSt(s => ({ idx: (s.idx + 1) % n, prev: s.idx, dir: 1 })) }, 11000)
    return () => clearInterval(t)
  }, [paused, n, st.idx]) // al cambiar de banner (solo o a mano) la cuenta de 7 s empieza de nuevo
  return (
    <div className="s-hs" role="region" aria-roledescription="carrusel" aria-label="Novedades" style={{ '--dir': st.dir } as React.CSSProperties}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={e => { if ((e.target as HTMLElement).matches(':focus-visible')) setPaused(true) }} onBlurCapture={() => setPaused(false)}
      onTouchStart={e => { setTouchX(e.touches[0].clientX); setPaused(true) }}
      onTouchEnd={e => { if (touchX !== null) { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 45) go(st.idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1) } setTouchX(null); setPaused(false) }}>
      {slides.map((s, i) => (
        <div key={i} className={`s-hs-slide${i === st.idx && st.prev !== null ? ' in' : ''}${i === st.prev ? ' out' : ''}`}
          inert={i !== st.idx || undefined} aria-hidden={i !== st.idx || undefined}>{s}</div>
      ))}
      <div className="s-hs-dots">
        {slides.map((_, i) => <button key={i} type="button" className={i === st.idx ? 'on' : ''} aria-label={`Ver banner ${i + 1}`} aria-current={i === st.idx || undefined} onClick={() => go(i)} />)}
      </div>
    </div>
  )
}

function Carousel({ section }: { section: Extract<Section, { type: 'carousel' }> }) {
  const [i, setI] = useState(0)
  const n = section.slides.length
  useEffect(() => {
    if (!section.autoplay || n < 2) return
    const t = setInterval(() => setI(x => (x + 1) % n), 5500)
    return () => clearInterval(t)
  }, [section.autoplay, n])
  if (n === 0) return null
  const idx = Math.min(i, n - 1)

  return (
    <section className="s-section" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
      <div className="s-wrap">
        <div className="s-carousel">
          <div className="s-carousel-track" style={{ transform: `translateX(-${idx * 100}%)` }}>
            {section.slides.map(sl => (
              <div className="s-slide" key={sl.id}>
                {sl.image ? <img className="s-slide-img" src={sl.image} alt="" /> : <div className="s-slide-img s-slide-empty" />}
                <div className="s-slide-shade" />
                <div className="s-slide-copy">
                  {sl.title && <h3>{sl.title}</h3>}
                  {sl.text && <p>{sl.text}</p>}
                  <Buttons list={sl.buttons} />
                </div>
              </div>
            ))}
          </div>
          {n > 1 && (
            <>
              <button className="s-car-btn prev" aria-label="Anterior" onClick={() => setI((idx - 1 + n) % n)}><ChevronLeft size={22} /></button>
              <button className="s-car-btn next" aria-label="Siguiente" onClick={() => setI((idx + 1) % n)}><ChevronRight size={22} /></button>
              <div className="s-car-dots">
                {section.slides.map((sl, k) => <button key={sl.id} aria-label={`Ir a ${k + 1}`} className={k === idx ? 'on' : ''} onClick={() => setI(k)} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

/** Opiniones de clientes ya aprobadas en el panel. Si todavía no hay ninguna, la sección no se muestra. */
function Reviews({ section }: { section: Extract<Section, { type: 'reviews' }> }) {
  const [list, setList] = useState<PublicReview[] | null>(null)
  useEffect(() => {
    let off = false
    fetch('/api/reviews').then(r => (r.ok ? r.json() : null))
      .then(d => { if (!off) setList(d?.reviews ?? []) }).catch(() => { if (!off) setList([]) })
    return () => { off = true }
  }, [])
  if (!list?.length) return null
  const shown = list.slice(0, section.limit || 6)
  const avg = list.reduce((a, r) => a + r.rating, 0) / list.length
  return (
    <section className="s-section s-rv-sec">
      <div className="s-wrap">
        <Head eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} center />
        <p className="s-rv-avg" aria-label={`${avg.toFixed(1)} de 5 según ${list.length} opiniones`}>
          <Star size={16} fill="currentColor" aria-hidden /> <b>{avg.toFixed(1).replace('.', ',')}</b> <span>· {list.length} {list.length === 1 ? 'opinión' : 'opiniones'}</span>
        </p>
        <div className="s-rv-grid">
          {shown.map(r => (
            <article className="s-rv-card" key={r.id}>
              {r.photos[0] && (
                <a className="s-rv-ph" href={r.photos[0]} target="_blank" rel="noopener noreferrer" aria-label={`Ver la foto de ${r.name}`}>
                  <img src={r.photos[0]} alt={`Figura de ${r.name}`} loading="lazy" />
                  {r.photos.length > 1 && <span>+{r.photos.length - 1}</span>}
                </a>
              )}
              <div className="s-rv-b">
                <div className="s-rv-stars" role="img" aria-label={`${r.rating} de 5 estrellas`}>
                  {[1, 2, 3, 4, 5].map(n => <Star key={n} size={16} fill={n <= r.rating ? 'currentColor' : 'none'} className={n <= r.rating ? 'on' : ''} aria-hidden />)}
                </div>
                <p className="s-rv-t">{r.text}</p>
                <div className="s-rv-f">
                  <b>{r.name}</b>{r.city && <span>{r.city}</span>}
                  {r.figure && <em>Pidió: {r.figure}</em>}
                </div>
              </div>
            </article>
          ))}
        </div>
        <Buttons list={section.buttons} center />
      </div>
    </section>
  )
}

function Products({ section }: { section: Extract<Section, { type: 'products' }> }) {
  const { products, loading } = useStore()
  const { settings } = useSite()
  const cat = (section.category || '').trim().toLowerCase()
  const byCat = cat ? products.filter(p => (p.category || '').toLowerCase() === cat) : products
  const byFilters = section.series?.trim() ? byCat.filter(p => inSerie(p, section.series as string)) : byCat
  // Figuras elegidas a mano en el panel: salen esas, en ese orden (si ya no existe ninguna, se usa el criterio de siempre).
  const picked = (section.productIds ?? []).map(id => products.find(p => p.id === id)).filter((p): p is (typeof products)[number] => !!p)
  const manual = picked.length > 0
  const pool = manual ? picked : section.newestFirst ? [...byFilters].reverse() : byFilters
  const list = pool.slice(0, manual ? 12 : section.limit || 4)
  if (list.length === 0) {
    // mientras llegan los productos se muestra el esqueleto de la sección (la de cuotas no, porque puede no existir)
    if (!loading || section.variant === 'cuotas') return null
    const n = section.variant === 'shelf' ? 3 : section.limit || 4
    if (section.variant === 'shelf') {
      return (
        <section className="s-section s-shelf-sec">
          <div className="s-wrap">
            <div className={`s-shelf${section.align === 'right' ? ' s-shelf-right' : ''}`}>
              <div className="s-shelf-head"><div>{section.eyebrow && <span className="s-shelf-eyebrow">{section.eyebrow}</span>}<h2>{section.title}</h2>{section.subtitle && <p>{section.subtitle}</p>}</div></div>
              <SkeletonCards n={n} className="s-shelf-row" />
            </div>
          </div>
        </section>
      )
    }
    return (
      <section className="s-section">
        <div className="s-wrap">
          <Head eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} center />
          <SkeletonCards n={n} className={section.id === 'productos' ? 's-desk-4' : ''} />
        </div>
      </section>
    )
  }

  if (section.variant === 'cuotas') {
    // Solo las figuras que se marcaron "en 3 cuotas" en el panel, con precio en pesos, y solo si las cuotas están activadas.
    if (!settings.cuotas?.enabled) return null
    const rows = pool.filter(p => p.cuotas && !p.priceUnavailable).slice(0, manual ? 12 : section.limit || 4)
      .map(p => ({ p, c: cuotasOf(p.price, settings.cuotas.rate) })).filter(x => x.c)
    if (rows.length === 0) return null
    const link = section.buttons?.find(b => b.kind === 'link')
    const count = rows[0].c!.count
    return (
      <section className="s-section s-cc-sec">
        <div className="s-wrap">
          <div className="s-cc">
            <div className="s-cc-left">
              <span className="s-cc-eyebrow"><CardIcon size={16} aria-hidden /> {section.eyebrow || 'Tarjeta de crédito'}</span>
              <h2>{section.title}</h2>
              {section.subtitle && <p className="s-cc-sub">{section.subtitle}</p>}
              {/* Tarjeta de crédito ilustrada (adelante) con otra tarjeta asomando atrás */}
              <div className="s-cc-visual" aria-hidden="true">
                <div className="s-cc-card back" />
                <div className="s-cc-card front">
                  <div className="s-cc-top">
                    <span className="s-cc-chip" />
                    <svg className="s-cc-wave" width="22" height="26" viewBox="0 0 22 26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7c3 3.6 3 8.4 0 12"/><path d="M9 4c4.6 5.4 4.6 12.6 0 18"/><path d="M14 1c6.2 7.2 6.2 16.8 0 24"/></svg>
                    <span className="s-cc-brand"><img src="/brand/mascota-mark.png" alt="" />ChillaLabs</span>
                  </div>
                  <div className="s-cc-big"><b>{count}</b><span>cuotas</span><i><QrCode size={15} strokeWidth={2.4} /> Pagá con QR</i></div>
                  <div className="s-cc-bottom">
                    <div><small>Tarjeta de crédito</small><strong>Visa · Mastercard</strong></div>
                    <span className="s-cc-rings"><i /><i /></span>
                  </div>
                </div>
              </div>
            </div>
            <div className="s-cc-panel">
              <ul className="s-cc-list">
                {rows.map(({ p, c }) => (
                  <li key={p.id}>
                    <a className="s-cc-row" href={`/producto/${p.id}?pago=cuotas`}>
                      <span className="s-cc-thumb" style={customBg(p.bg) ? { background: customBg(p.bg) } : undefined}>
                        {p.image ? <ProductImg src={p.image} widths={[128, 256]} sizes="64px" style={frameStyle(p.cover)} /> : <Package size={26} aria-hidden />}
                      </span>
                      <span className="s-cc-info">
                        <strong>{p.name}</strong>
                        <small>{p.series}</small>
                      </span>
                      <span className="s-cc-amt">
                        <small>{c!.count} cuotas de</small>
                        <strong>{formatARS(c!.each)}</strong>
                        <em>Total {formatARS(c!.total)}</em>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              {link && <a className="s-cc-more" href={!link.href || link.href === '/catalogo' ? '/catalogo?pago=cuotas' : link.href}>{link.label || 'Ver todos'} <ChevronRight size={18} /></a>}
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (section.variant === 'shelf') {
    const link = section.buttons?.find(b => b.kind === 'link')
    return (
      <section className="s-section s-shelf-sec">
        <div className="s-wrap">
          <div className={`s-shelf${section.align === 'right' ? ' s-shelf-right' : ''}`}>
            <div className="s-shelf-head">
              <div>
                {section.eyebrow && <span className="s-shelf-eyebrow">{section.eyebrow}</span>}
                <h2>{section.title}</h2>
                {section.subtitle && <p>{section.subtitle}</p>}
              </div>
              {link && <a className="s-shelf-link" href={link.href || '/catalogo'}>{link.label || 'Ver todos'} <ChevronRight size={16} /></a>}
            </div>
            <AutoScroll className="s-grid s-snap s-shelf-row" interval={3800}>{list.map(p => <ProductCard key={p.id} product={p} />)}</AutoScroll>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="s-section">
      <div className="s-wrap">
        <Head eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} center />
        <AutoScroll className={`s-grid s-snap${section.id === 'productos' ? ' s-desk-4' : ''}`}>{list.map(p => <ProductCard key={p.id} product={p} />)}</AutoScroll>
        {section.buttons?.length > 0 && <div className="s-sec-btn"><Buttons list={section.buttons} center /></div>}
      </div>
    </section>
  )
}

export default function SectionRenderer({ section }: { section: Section }) {
  const { products } = useStore()
  const { settings } = useSite()
  if (!section.visible) return null

  switch (section.type) {
    case 'hero': {
      const [l1, ...rest] = section.title.split('\n')
      const promo = section.promo ?? DEFAULT_HERO_PROMO
      const [p1, ...pRest] = promo.title.split('\n')
      const social = section.social ?? DEFAULT_HERO_SOCIAL
      const [i1, ...iRest] = social.title.split('\n')
      const deco = (
        <>
          <span className="s-cube c1"><svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2l9 5v10l-9 5-9-5V7z" fill="#8C6EBA"/><path d="M12 2l9 5-9 5-9-5z" fill="#B79BDD"/><path d="M12 12l9-5v10l-9 5z" fill="#9F83CB"/></svg></span>
              <span className="s-cube c2"><svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2l9 5v10l-9 5-9-5V7z" fill="#5BBF93"/><path d="M12 2l9 5-9 5-9-5z" fill="#9BE0BF"/><path d="M12 12l9-5v10l-9 5z" fill="#79D1AB"/></svg></span>
              <span className="s-cube c3"><svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2l9 5v10l-9 5-9-5V7z" fill="#F0A057"/><path d="M12 2l9 5-9 5-9-5z" fill="#FFC98F"/><path d="M12 12l9-5v10l-9 5z" fill="#F7B576"/></svg></span>
              <svg className="s-spark a" width="20" height="20" viewBox="0 0 24 24"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="#F4C95D"/></svg>
              <svg className="s-spark b" width="14" height="14" viewBox="0 0 24 24"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="#B79BDD"/></svg>
              <svg className="s-spark c" width="12" height="12" viewBox="0 0 24 24"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="#CCB6EA"/></svg>
        </>
      )
      const heroSlide = (
        <section className="s-hero">
          <div className="s-wrap s-hero-grid">
            <div className="s-hero-copy">
              {section.eyebrow && <span className="s-chip"><i />{section.eyebrow}</span>}
              <h1 className="s-h1"><span>{l1}</span>{rest.length > 0 && <span className="s-h1-2">{rest.join(' ')}</span>}</h1>
              {section.text && <p className="s-lead">{rich(section.text)}</p>}
              <Buttons list={section.buttons} large />
              {section.highlights?.length > 0 && (
                <div className="s-hero-points">
                  {section.highlights.map((h, i) => <div key={i}><strong>{h.title}</strong>{h.text}</div>)}
                </div>
              )}
            </div>
            <div className="s-hero-visual">
              <span className="s-hero-glow" aria-hidden />
              <span className="s-hero-ring" />
              <span className="s-hero-ring2" />
              <span className="s-hero-seal" aria-hidden>
                <svg viewBox="0 0 100 100">
                  <defs><path id="s-hero-circle" d="M50,50 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0" /></defs>
                  <text><textPath href="#s-hero-circle">HECHAS A MANO ✦ EN RESINA ✦ </textPath></text>
                </svg>
                <img src="/brand/icon-brush.svg" alt="" />
              </span>
              <span className="s-hero-chip hc1"><img src="/brand/icon-gem.svg" alt="" />Resina 100%</span>
              <span className="s-hero-chip hc2"><img src="/brand/icon-brush.svg" alt="" />Pintado a mano</span>
              <span className="s-hero-chip hc3"><img src="/brand/icon-pkg.svg" alt="" />ChillaBox</span>
              <img className="logo" src={section.image || '/brand/mascota-mark.png'} alt="" />
              {deco}
            </div>
          </div>
        </section>
      )
      const cards = (where: string) => (
        <div className={`s-promo-cards ${where}`}>
          {promo.options.filter(o => o.kind !== 'cuotas' || settings.cuotas.enabled).map((o, i) => (
            <div className={`s-promo-card k-${o.kind || 'single'}`} key={i} style={{ '--i': i } as React.CSSProperties}>
              <span className="s-promo-ic" aria-hidden>
                {o.kind === 'cuotas' ? <CardIcon size={24} /> : o.kind === 'split' ? <PiggyBank size={24} /> : <Wallet size={24} />}
              </span>
              <div className="s-promo-tx">
                <h3>{o.title}</h3>
                <p>{o.text}</p>
                {o.kind === 'split' && <span className="s-promo-bar" aria-hidden><i>50 % seña</i><b>50 % al terminar</b></span>}
              </div>
              {o.kind === 'cuotas' && <span className="s-promo-brand" aria-hidden>VISA · MASTERCARD</span>}
            </div>
          ))}
        </div>
      )
      const promoSlide = (
        <section className="s-hero s-promo">
          <div className="s-wrap s-hero-grid">
            <div className="s-hero-copy">
              {promo.eyebrow && <span className="s-chip"><i />{promo.eyebrow}</span>}
              <h2 className="s-h1"><span>{p1}</span>{pRest.length > 0 && <span className="s-h1-2">{pRest.join(' ')}</span>}</h2>
              {promo.text && <p className="s-lead">{rich(promo.text)}</p>}
              <Buttons list={promo.buttons} large />
              {(promo.points ?? []).length > 0 && (
                <div className="s-hero-points">
                  {(promo.points ?? []).map((h, i) => <div key={i}><strong>{h.title}</strong>{h.text}</div>)}
                </div>
              )}
              {cards('on-copy')}
            </div>
            <div className="s-hero-visual s-promo-visual">
              <span className="s-promo-deco" aria-hidden>
                <span className="s-hero-glow" />
                <span className="s-hero-ring" />
                <span className="s-hero-ring2" />
              </span>
              <span className="s-hero-seal" aria-hidden>
                <svg viewBox="0 0 100 100">
                  <defs><path id="s-promo-circle" d="M50,50 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0" /></defs>
                  <text><textPath href="#s-promo-circle">PEDÍ POR WHATSAPP ✦ PAGÁ COMO QUIERAS ✦ </textPath></text>
                </svg>
                <img src="/brand/icon-sparkle.svg" alt="" />
              </span>
              <svg className="s-promo-art" viewBox="0 0 220 170" aria-hidden>
                <defs>
                  <linearGradient id="spa-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B79BDD" /><stop offset=".55" stopColor="#8B6CB8" /><stop offset="1" stopColor="#5C4780" /></linearGradient>
                  <linearGradient id="spa-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9BE0BF" /><stop offset="1" stopColor="#55BF93" /></linearGradient>
                </defs>
                <g transform="rotate(10 120 90)">
                  <rect x="40" y="26" width="150" height="96" rx="14" fill="url(#spa-back)" />
                  <rect x="40" y="48" width="150" height="14" fill="#fff" opacity=".28" />
                </g>
                <g transform="rotate(-8 100 92)">
                  <rect x="22" y="40" width="156" height="100" rx="15" fill="url(#spa-card)" />
                  <circle cx="150" cy="60" r="28" fill="#fff" opacity=".12" />
                  <rect x="40" y="62" width="28" height="22" rx="5" fill="#F4C95D" />
                  <rect x="22" y="98" width="156" height="9" fill="#fff" opacity=".22" />
                  <rect x="40" y="119" width="50" height="6" rx="3" fill="#fff" opacity=".7" />
                  <rect x="98" y="119" width="24" height="6" rx="3" fill="#fff" opacity=".4" />
                </g>
                <path d="M30 22l2.6 8.6L41 33l-8.4 2.4L30 44l-2.6-8.6L19 33l8.4-2.4z" fill="#F4C95D" />
              </svg>
              {cards('on-visual')}
              {deco}
            </div>
          </div>
        </section>
      )
      const socialSlide = (
        <section className="s-hero s-social">
          <div className="s-wrap s-hero-grid">
            <div className="s-hero-copy">
              {social.eyebrow && <span className="s-chip"><i />{social.eyebrow}</span>}
              <h2 className="s-h1"><span>{i1}</span>{iRest.length > 0 && <span className="s-h1-2">{iRest.join(' ')}</span>}</h2>
              {social.text && <p className="s-lead">{rich(social.text)}</p>}
              <div className="s-hero-actions">
                <a className="s-btn s-btn-ig" href={social.url} target="_blank" rel="noopener noreferrer"><IgIcon size={18} /> {social.buttonLabel}</a>
              </div>
              {social.points.filter(Boolean).length > 0 && (
                <ul className="s-social-pts">
                  {social.points.filter(Boolean).map((t, i) => <li key={i}><Sparkles size={14} /> {t}</li>)}
                </ul>
              )}
            </div>
            <div className="s-hero-visual s-social-visual">
              <span className="s-promo-deco" aria-hidden>
                <span className="s-hero-glow" />
                <span className="s-hero-ring" />
                <span className="s-hero-ring2" />
              </span>
              <span className="s-social-frame">
                <a className="s-social-photo" href={social.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${social.handle} en Instagram`}>
                  {social.image ? <img src={social.image} alt="Dai, de ChillaLabs, junto a una figura sin pintar" /> : <span className="s-ig-empty" />}
                </a>
              </span>
              <a className="s-social-handle" href={social.url} target="_blank" rel="noopener noreferrer"><IgIcon size={16} /> {social.handle}</a>
              {deco}
            </div>
          </div>
        </section>
      )
      const slides = [heroSlide, ...(promo.enabled ? [promoSlide] : []), ...(social.enabled ? [socialSlide] : [])]
      return (
        <>
        {slides.length > 1 ? <HeroSlides slides={slides} /> : heroSlide}
        <div className="s-trust">
          {[0, 1].map(n => (
            <div className="s-trust-track" key={n} aria-hidden={n === 1 ? true : undefined}>
              <span><img src="/brand/icon-gem.svg" alt="" />Resina de alta calidad</span>
              <span><img src="/brand/icon-brush.svg" alt="" />Pintado a mano</span>
              <span><img src="/brand/icon-sparkle.svg" alt="" />Aerógrafo</span>
              <span><img src="/brand/icon-pkg.svg" alt="" />Envío seguro</span>
              <span><img src="/brand/icon-sparkle.svg" alt="" />Piezas únicas</span>
            </div>
          ))}
        </div>
        </>
      )
    }
    case 'banner':
      return (
        <section className="s-section" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
          <div className="s-wrap">
            <div className="s-banner">
              {section.image ? <img className="s-slide-img" src={section.image} alt="" /> : <div className="s-slide-img s-slide-empty" />}
              <div className="s-slide-shade" />
              <div className={`s-slide-copy${section.align === 'center' ? ' center' : ''}`}>
                {section.title && <h3>{section.title}</h3>}
                {section.text && <p>{section.text}</p>}
                <Buttons list={section.buttons} center={section.align === 'center'} />
              </div>
            </div>
          </div>
        </section>
      )
    case 'carousel': return <Carousel section={section} />
    case 'imageText':
      return (
        <section className={`s-section${section.tinted ? ' tint' : ''}`}>
          <div className={`s-wrap s-about-grid${section.imageSide === 'right' ? ' flip' : ''}`}>
            <div className="s-it-img">{section.image ? <img src={section.image} alt="" /> : null}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              {section.eyebrow && <span className="s-eyebrow">{section.eyebrow}</span>}
              {section.title && <h2 className="s-h2">{section.title}</h2>}
              {section.text && <div className="s-prose" style={{ whiteSpace: 'pre-line' }}>{section.text}</div>}
              <Buttons list={section.buttons} />
            </div>
          </div>
        </section>
      )
    case 'products': return <Products section={section} />
    case 'reviews': return <Reviews section={section} />
    case 'steps':
      return (
        <section className={`s-section${section.tinted ? ' tint' : ''}`}>
          <div className="s-wrap">
            <Head eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} />
            <AutoScroll className="s-steps s-snap" style={{ gridTemplateColumns: section.items.length === 3 ? 'repeat(3, minmax(0, 1fr))' : undefined }} data-n={section.items.length}>
              {section.items.map((it, i) => {
                const Icon = ICONS[it.icon] || Star
                return (
                  <div className="s-step" key={i}>
                    {section.id === 'proceso'
                      ? <img className="s-step-n s-step-mascot" src={`/brand/steps/mascota-${(i % 4) + 1}.svg`} alt="" aria-hidden />
                      : <span className="s-step-n" aria-hidden>{String(i + 1).padStart(2, '0')}</span>}
                    <div className="s-step-icon"><Icon size={22} /></div>
                    <h3>{it.title}</h3>
                    <p>{rich(it.text)}</p>
                  </div>
                )
              })}
            </AutoScroll>
          </div>
        </section>
      )
    case 'gallery':
      return (
        <section className="s-section s-gallery-sec">
          <div className="s-wrap">
            <Head eyebrow={section.eyebrow} title={section.title} subtitle={section.subtitle} center />
            <GalleryCollage items={section.items} />
            {section.buttons?.length > 0 && <div className="s-sec-btn"><Buttons list={section.buttons} center /></div>}
          </div>
        </section>
      )
    case 'instagram':
      return (
        <section className="s-section s-ig-sec">
          <div className="s-wrap"><InstagramBlock {...section} /></div>
        </section>
      )
    case 'cta':
      return (
        <section className="s-section" style={{ paddingTop: 0 }}>
          <div className="s-wrap">
            <div className="s-cta">
              <h2 className="s-h2">{section.title}</h2>
              {section.text && <p>{section.text}</p>}
              <Buttons list={section.buttons} large center />
            </div>
          </div>
        </section>
      )
    case 'text':
      return (
        <section className="s-section">
          <div className="s-wrap" style={{ maxWidth: 760, textAlign: section.center ? 'center' : 'left' }}>
            <Head eyebrow={section.eyebrow} title={section.title} center={section.center} />
            <div className="s-prose" style={{ whiteSpace: 'pre-line' }}>{section.text}</div>
          </div>
        </section>
      )
  }
}
