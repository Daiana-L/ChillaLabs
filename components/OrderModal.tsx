'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { X, Package } from 'lucide-react'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import { Product } from '@/types'
import { formatARS, formatSize } from '@/lib/format'
import { waLink } from '@/lib/whatsapp'
import { listPriceOf, offPercent } from '@/lib/pricing'
import { customBg } from '@/lib/productBg'
import { track } from '@/lib/track'
import { PayChoice, CuotasCard, type PayMode } from '@/components/PayOptions'
import type { CuotasInfo } from '@/lib/cuotas'

interface Props {
  product: Product
  finalPrice: number
  deposit: number
  cuotas: CuotasInfo | null
  payMode: PayMode
  onPayMode: (m: PayMode) => void
  message: string
  onClose: () => void
  onFail: (message: string) => void
}

/** "Pedí tu figura": modal en desktop, bottom sheet en mobile. Resume el pedido y abre WhatsApp. */
export default function OrderModal({ product, finalPrice, deposit, cuotas, payMode, onPayMode, message, onClose, onFail }: Props) {
  const router = useRouter()
  const noSplit = !!product.noSplit                    // figura que no se ofrece en 2 pagos (solo pago único o cuotas)
  const first: PayMode = noSplit ? 'full' : 'split'
  const isCuotas = !!cuotas && payMode === 'cuotas'
  const start = product.type === 'stock' ? <>la <strong>preparamos para el envío</strong></> : <><strong>empezamos a fabricar</strong> tu figura</>

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  const send = () => {
    // Navegadores internos (Instagram, Facebook): las ventanas nuevas no son confiables ahí y el pedido podía
    // darse por enviado sin abrir WhatsApp. Se navega en la misma pestaña, que es lo que mejor funciona.
    if (/Instagram|FBAN|FBAV|FB_IAB|Messenger/i.test(navigator.userAgent)) {
      track('pedido_enviado_whatsapp', { figura: product.name, navegador: 'instagram_facebook' })
      window.location.assign(waLink(message))
      return
    }
    let w: Window | null = null
    try { w = window.open(waLink(message), '_blank') } catch { w = null }
    if (!w) { track('pedido_whatsapp_bloqueado'); onFail(message); return }
    track('pedido_enviado_whatsapp', { figura: product.name })
    try { w.opener = null } catch { /* noop */ }
    router.push('/pedido-enviado')
  }

  const img = product.images?.[0] || product.image
  const was = finalPrice < product.price ? product.price : listPriceOf(product)

  return (
    <div className="p-overlay" onClick={onClose}>
      <div className="p-sheet" role="dialog" aria-modal="true" aria-labelledby="p-sheet-title" onClick={e => e.stopPropagation()}>
        <span className="p-sheet-handle" aria-hidden />
        <div className="p-sheet-head">
          <h2 id="p-sheet-title">Pedí tu figura</h2>
          <button type="button" className="p-sheet-x" onClick={onClose} aria-label="Cerrar"><X size={16} /></button>
        </div>

        <div className="p-sum">
          <div className="p-sum-th" style={customBg(product.bg) ? { background: customBg(product.bg) } : !img && product.bg ? { background: product.bg } : undefined}>
            {img ? <img src={img} alt="" /> : <Package size={20} />}
          </div>
          <div>
            <div className="p-sum-name">{product.name}</div>
            <div className="p-sum-meta">{product.series} · {formatSize(product.size)} · 100% resina</div>
          </div>
        </div>

        {cuotas && isCuotas ? (
          <div className="p-price p-price-sm p-price-cuotas"><CuotasCard cuotas={cuotas} noSplit={noSplit} onBack={() => onPayMode(first)} /></div>
        ) : (
        <div className="p-price p-price-sm">
          <div className="p-price-main">
            {was && <span className="p-price-old">{formatARS(was)}</span>}
            {formatARS(finalPrice)}
            {was && <span className="p-price-tag">{offPercent(was, finalPrice)}% OFF</span>}
          </div>
          {cuotas ? (
            <PayChoice deposit={deposit} rest={finalPrice - deposit} cuotas={cuotas} mode={payMode} onMode={onPayMode} noSplit={noSplit} total={finalPrice} />
          ) : noSplit ? (
            <div className="p-price-pay">Lo pagás completo, en un solo pago</div>
          ) : (<>
            <div className="p-price-pay">Pagalo en 1 pago o en 2 pagos</div>
            <div className="p-split">
              <div className="p-split-a"><span>Seña 50% <em>PARA EMPEZAR</em></span><strong>{formatARS(deposit)}</strong></div>
              <div className="p-split-b"><span>Resto al finalizar</span><strong>{formatARS(finalPrice - deposit)}</strong></div>
            </div>
          </>)}
        </div>

        )}

        <ol className="p-explain">
          {isCuotas ? (<>
            <li><b>1</b><span>Te paso por WhatsApp el <strong>QR de pago</strong> para abonar <strong>todo en {cuotas.count} cuotas</strong> con tarjeta de crédito <strong>Visa</strong> o <strong>Mastercard</strong>.</span></li>
            <li><b>2</b><span>Cuando se acredita, {start}.</span></li>
          </>) : noSplit ? (<>
            <li><b>1</b><span>Te paso por WhatsApp los <strong>datos para pagar</strong> el total de una sola vez.</span></li>
            <li><b>2</b><span>Cuando se acredita, {start}.</span></li>
          </>) : (<>
            <li><b>1</b><span>Con la <strong>seña</strong> reservás tu lugar y <strong>empezamos a fabricar</strong>.</span></li>
            <li><b>2</b><span>El <strong>resto</strong> lo pagás <strong>cuando la figura está terminada</strong>.</span></li>
          </>)}
        </ol>

        <button type="button" className="s-btn s-btn-wa s-btn-lg s-btn-block" onClick={send}>
          <WhatsAppIcon size={18} /> Pedir por WhatsApp
        </button>
        <p className="p-note">Al tocar el botón se abre WhatsApp con un mensaje listo que incluye esta figura. El precio se <strong>confirma por WhatsApp</strong> antes de pagar.</p>
      </div>
    </div>
  )
}
