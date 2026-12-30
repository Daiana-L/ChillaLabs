'use client'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Search, X, ArrowUpDown, CreditCard } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import type { Product } from '@/types'
import { useStore } from '@/lib/StoreContext'
import ProductCard from '@/components/ProductCard'
import { SkeletonCards } from '@/components/Skeletons'
import StateIllustration from '@/components/StateIllustration'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import { waLink, WA_GENERAL_MESSAGE } from '@/lib/whatsapp'
import { track } from '@/lib/track'
import { useSite } from '@/lib/SiteContext'
import { cuotasOf } from '@/lib/cuotas'

type Kind = 'all' | 'preventa' | 'stock'
type Sort = 'new' | 'asc' | 'desc'
const BASE_CATEGORIES = ['Anime', 'Videojuegos']
const KINDS: { id: Kind; label: string }[] = [{ id: 'all', label: 'Todas' }, { id: 'preventa', label: 'A pedido' }, { id: 'stock', label: 'En stock' }]
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export default function CatalogoPage() {
  const { products, loading, error, refetch } = useStore()
  const [filter, setFilter] = useState('Todas')
  const [kind, setKind] = useState<Kind>('all')
  const [sort, setSort] = useState<Sort>('new')
  const [query, setQuery] = useState('')
  const { settings } = useSite()
  const sp = useSearchParams()
  const [cuotasOnly, setCuotasOnly] = useState(sp.get('pago') === 'cuotas')
  // El filtro de cuotas existe solo si están activadas y hay figuras marcadas.
  const cuotasOn = !!settings.cuotas?.enabled && products.some(p => p.cuotas)
  const onlyC = cuotasOnly && cuotasOn
  // Anime y Videojuegos siempre se ofrecen (aunque todavía no haya figuras de una); se suman las otras categorías que existan.
  const categories = ['Todas', ...Array.from(new Set([...BASE_CATEGORIES, ...products.map(p => p.category).filter(Boolean)]))]
  const price = (p: Product) => p.priceUsd ?? p.price

  const list = useMemo(() => {
    const q = norm(query)
    const l = products.filter(p =>
      (filter === 'Todas' || p.category === filter) &&
      (kind === 'all' || (kind === 'stock' ? p.type === 'stock' : p.type !== 'stock')) &&
      (!onlyC || p.cuotas) &&
      (!q || norm(p.name).includes(q) || norm(p.series || '').includes(q)))
    return [...l].sort((a, b) => sort === 'asc' ? price(a) - price(b) : sort === 'desc' ? price(b) - price(a) : b.id - a.id)
  }, [products, filter, kind, sort, query, onlyC])

  // Analítica: qué filtran / ordenan / buscan (se ignora la primera carga)
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return }
    track('catalogo_filtro', { filtro_categoria: filter, filtro_tipo: kind, filtro_orden: sort, filtro_cuotas: onlyC })
  }, [filter, kind, sort, onlyC])
  useEffect(() => {
    const t = query.trim()
    if (t.length < 3) return
    const id = setTimeout(() => track('catalogo_busqueda', { busqueda: t.slice(0, 40) }), 1200)
    return () => clearTimeout(id)
  }, [query])

  const filtering = filter !== 'Todas' || kind !== 'all' || !!query.trim() || onlyC
  const clearAll = () => { setQuery(''); setFilter('Todas'); setKind('all'); setCuotasOnly(false) }
  const q = query.trim()
  const newFigureMsg = q ? `${WA_GENERAL_MESSAGE} ${q}` : WA_GENERAL_MESSAGE

  const showError = !loading && error && products.length === 0
  const showEmptyCatalog = !loading && !error && products.length === 0
  const showNoResults = !loading && products.length > 0 && list.length === 0

  return (
    <div className="p-catalog">
      <section className="p-band">
        <div className="p-band-in">
          <div className="p-band-title">
            <h1>Catálogo</h1>
            <p>Todas se hacen a pedido · 100% resina · pintadas a mano</p>
          </div>
          <label className="p-search">
            <Search size={18} aria-hidden />
            <input type="search" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Buscar por personaje o serie" aria-label="Buscar por personaje o serie" />
            {query && <button type="button" className="p-search-clear" onClick={() => setQuery('')} aria-label="Borrar búsqueda"><X size={16} /></button>}
          </label>
        </div>
      </section>

      {products.length > 0 && (
        <section className="p-body p-filterbar">
            <div className="p-filters">
              <div className="p-chips" role="group" aria-label="Categorías">
                {categories.map(c => (
                  <Fragment key={c}>
                    <button type="button" className={`p-chip${filter === c ? ' on' : ''}`} aria-pressed={filter === c} onClick={() => setFilter(c)}>{c}</button>
                    {c === 'Todas' && cuotasOn && (
                      <button type="button" className={`p-chip p-chip-cuotas${onlyC ? ' on' : ''}`} aria-pressed={onlyC} onClick={() => setCuotasOnly(v => !v)}><CreditCard size={15} aria-hidden /> 3 cuotas</button>
                    )}
                  </Fragment>
                ))}
              </div>
              <div className="p-filters-row">
                <div className="p-seg" role="group" aria-label="Tipo de figura">
                  {KINDS.map(k => (
                    <button key={k.id} type="button" className={kind === k.id ? 'on' : ''} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>
                  ))}
                </div>
                <label className="p-sort">
                  <ArrowUpDown size={16} aria-hidden />
                  <select value={sort} onChange={e => setSort(e.target.value as Sort)} aria-label="Ordenar por">
                    <option value="new">Más nuevas</option>
                    <option value="asc">Menor precio</option>
                    <option value="desc">Mayor precio</option>
                  </select>
                </label>
              </div>
              <div className="p-count" aria-live="polite">
                <span>{list.length} {list.length === 1 ? 'figura' : 'figuras'}</span>
                {filtering && <button type="button" onClick={clearAll}>Limpiar<span className="p-count-long"> filtros</span></button>}
              </div>
            </div>
        </section>
      )}

      {showError && (
        <section className="p-state">
          <StateIllustration variant="offline" />
          <h2 className="p-state-title">No pudimos cargar el catálogo</h2>
          <p className="p-state-text">Parece un problema de conexión o del servidor (503). Tus datos están a salvo.</p>
          <div className="p-state-actions">
            <button type="button" className="s-btn s-btn-primary" onClick={() => refetch()}>Reintentar</button>
            <a href={waLink(WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer" className="s-btn s-btn-outline">Escribinos por WhatsApp</a>
          </div>
        </section>
      )}

      {showEmptyCatalog && (
        <section className="p-state">
          <StateIllustration variant="search" />
          <h2 className="p-state-title">Estamos actualizando el catálogo</h2>
          <p className="p-state-text">Mientras tanto, contanos qué figura querés y la hacemos a pedido.</p>
          <div className="p-state-actions">
            <a href={waLink(WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer" className="s-btn s-btn-wa"><WhatsAppIcon size={16} /> Pedir una figura nueva</a>
          </div>
        </section>
      )}

      {showNoResults && (
        <section className="p-state">
          <StateIllustration variant="search" />
          <h2 className="p-state-title">{q ? 'No encontramos esa figura' : 'Todavía no hay figuras acá'}</h2>
          <p className="p-state-text">{q ? 'Probá con otro nombre o serie. Si no está en el catálogo, la podemos hacer igual.' : 'Probá con otro filtro. Si buscás algo en especial, la hacemos a pedido.'}</p>
          <div className="p-state-actions">
            <a href={waLink(newFigureMsg)} target="_blank" rel="noopener noreferrer" className="s-btn s-btn-wa"><WhatsAppIcon size={16} /> Pedir una figura nueva</a>
            <button type="button" className="s-btn s-btn-outline" onClick={clearAll}>Ver todo el catálogo</button>
          </div>
        </section>
      )}

      {(loading || products.length > 0) && (
        <section className="p-body">
          {list.length > 0 && <div className="s-grid p-grid">{list.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} cuotas={onlyC ? cuotasOf(p.price, settings.cuotas.rate) : undefined} />)}</div>}
          {loading && list.length === 0 && <SkeletonCards n={8} className="p-grid" />}
        </section>
      )}
    </div>
  )
}
