import Link from 'next/link'
import { Package, ArrowRight } from 'lucide-react'
import { Product } from '@/types'
import { formatARS, formatSize } from '@/lib/format'
import { listPriceOf, offPercent } from '@/lib/pricing'
import { frameStyle } from '@/lib/coverFrame'
import { customBg } from '@/lib/productBg'
import type { CuotasInfo } from '@/lib/cuotas'

export default function ProductCard({ product, className, cuotas, ...rest }: { product: Product; className?: string; cuotas?: CuotasInfo | null; [k: string]: unknown }) {
  const was = listPriceOf(product)
  return (
    <Link href={cuotas ? `/producto/${product.id}?pago=cuotas` : `/producto/${product.id}`} className={`s-card${className ? ` ${className}` : ''}`} {...rest}>
      <div className="s-card-img" style={customBg(product.bg) || (!product.image && product.bg) ? { background: customBg(product.bg) ?? product.bg } : undefined}>
        {product.image
          ? <img src={product.image} alt={product.name} loading="lazy" style={frameStyle(product.cover)} />
          : <Package size={44} strokeWidth={1.5} />}
      </div>
      <span className="s-badge"><i />{product.type === 'stock' ? 'EN STOCK' : 'A PEDIDO'}</span>
      <div className="s-card-body">
        <div className="s-card-name">{product.name}</div>
        <div className="s-card-series">{product.series}</div>
        <div className="s-card-row">
          <div>
            {cuotas && !product.priceUnavailable ? (
              <>
                <div className="s-card-cuo-lab">{cuotas.count} cuotas de</div>
                <div className="s-card-prices"><div className="s-card-price">{formatARS(cuotas.each)}</div></div>
                <div className="s-card-seña">Total {formatARS(cuotas.total)}</div>
              </>
            ) : product.priceUnavailable ? (
              <>
                <div className="s-card-price">USD {product.priceUsd}</div>
                <div className="s-card-seña">Consultá el precio en pesos</div>
              </>
            ) : (
              <>
                <div className="s-card-prices">
                  <div className="s-card-price">{formatARS(product.price)}</div>
                  {was && <><s className="s-card-old" aria-label={`Antes ${formatARS(was)}`}>{formatARS(was)}</s><span className="s-card-off">{offPercent(was, product.price)}% OFF</span></>}
                </div>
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
