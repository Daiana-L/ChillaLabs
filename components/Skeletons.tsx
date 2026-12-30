// Esqueletos de carga: se ven mientras llegan los productos, con la misma forma que el contenido final
// (así la página no "salta" cuando aparecen las tarjetas).
export function SkeletonCard() {
  return (
    <div className="sk-card" aria-hidden>
      <div className="sk sk-card-img" />
      <div className="sk-card-body">
        <div className="sk sk-line w70" />
        <div className="sk sk-line w45 sm" />
        <div className="sk-card-row"><div className="sk sk-line w40 lg" /><div className="sk sk-dot" /></div>
      </div>
    </div>
  )
}

export function SkeletonCards({ n = 4, className = '' }: { n?: number; className?: string }) {
  return (
    <div className={`s-grid sk-grid ${className}`.trim()} role="status" aria-label="Cargando figuras">
      {Array.from({ length: n }, (_, i) => <SkeletonCard key={i} />)}
    </div>
  )
}

export function SkeletonHead() {
  return (
    <div className="sk-head" aria-hidden>
      <div className="sk sk-line w20 sm" />
      <div className="sk sk-line w35 xl" />
      <div className="sk sk-line w45" />
    </div>
  )
}

export function ProductDetailSkeleton() {
  return (
    <section className="p-product" role="status" aria-label="Cargando figura">
      <div className="p-wrap sk-detail" aria-hidden>
        <div className="sk-detail-gal">
          <div className="sk sk-detail-photo" />
          <div className="sk-detail-thumbs">{[0, 1, 2, 3].map(i => <div key={i} className="sk sk-detail-thumb" />)}</div>
        </div>
        <div className="sk-detail-info">
          <div className="sk sk-line w25 sm" />
          <div className="sk sk-line w60 xl" />
          <div className="sk sk-detail-price" />
          <div className="sk sk-detail-input" />
          <div className="sk-detail-specs">{[0, 1, 2, 3].map(i => <div key={i} className="sk sk-detail-spec" />)}</div>
          <div className="sk sk-detail-btn" />
        </div>
      </div>
    </section>
  )
}
