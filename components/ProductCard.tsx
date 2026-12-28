import Link from 'next/link'
import { Package, ArrowRight } from 'lucide-react'
import { Product } from '@/types'
import { formatARS, formatSize } from '@/lib/format'

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/producto/${product.id}`} className="s-card">
      <div className="s-card-img" style={product.bg && !product.image ? { background: product.bg } : undefined}>
        {product.image
          ? <img src={product.image} alt={product.name} loading="lazy" />
          : <Package size={44} strokeWidth={1.5} />}
      </div>
      <span className="s-badge"><i />A PEDIDO</span>
      <div className="s-card-body">
        <div className="s-card-name">{product.name}</div>
        <div className="s-card-series">{product.series}</div>
        <div className="s-card-row">
          <div>
            {product.priceUnavailable ? (
              <>
                <div className="s-card-price">USD {product.priceUsd}</div>
                <div className="s-card-seña">Consultá el precio en pesos</div>
              </>
            ) : (
              <>
                <div className="s-card-price">{formatARS(product.price)}</div>
                <div className="s-card-seña">Seña 50% · {formatARS(Math.round(product.price / 2))}</div>
              </>
            )}
          </div>
          <span className="s-card-go" aria-hidden><ArrowRight size={16} /></span>
        </div>
      </div>
    </Link>
  )
}
