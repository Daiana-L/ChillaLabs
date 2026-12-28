'use client'
import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useStore } from '@/lib/StoreContext'
import ProductCard from '@/components/ProductCard'
import StateIllustration from '@/components/StateIllustration'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import { waLink, WA_GENERAL_MESSAGE } from '@/lib/whatsapp'

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export default function CatalogoPage() {
  const { products, loading, error, refetch } = useStore()
  const [filter, setFilter] = useState('Todas')
  const [query, setQuery] = useState('')
  const categories = ['Todas', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))]

  const list = useMemo(() => {
    const q = norm(query)
    return products.filter(p =>
      (filter === 'Todas' || p.category === filter) &&
      (!q || norm(p.name).includes(q) || norm(p.series || '').includes(q)))
  }, [products, filter, query])

  const clearAll = () => { setQuery(''); setFilter('Todas') }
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
          <h2 className="p-state-title">No encontramos esa figura</h2>
          <p className="p-state-text">Probá con otro nombre o serie. Si no está en el catálogo, la podemos hacer igual.</p>
          <div className="p-state-actions">
            <a href={waLink(newFigureMsg)} target="_blank" rel="noopener noreferrer" className="s-btn s-btn-wa"><WhatsAppIcon size={16} /> Pedir una figura nueva</a>
            <button type="button" className="s-btn s-btn-outline" onClick={clearAll}>Ver todo el catálogo</button>
          </div>
        </section>
      )}

      {(loading || list.length > 0) && (
        <section className="p-body">
          {categories.length > 2 && (
            <div className="p-chips" role="tablist" aria-label="Categorías">
              {categories.map(c => (
                <button key={c} type="button" className={`p-chip${filter === c ? ' on' : ''}`} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
          )}
          {list.length > 0 && <div className="s-grid p-grid">{list.map(p => <ProductCard key={p.id} product={p} />)}</div>}
          {loading && list.length === 0 && <div style={{ minHeight: '40vh' }} />}
        </section>
      )}
    </div>
  )
}
