'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, ChevronLeft, Package, AlertTriangle, AlertCircle, X } from 'lucide-react'
import { useStore } from '@/lib/StoreContext'
import ProductCard from '@/components/ProductCard'
import WhatsAppIcon from '@/components/WhatsAppIcon'
import StateIllustration from '@/components/StateIllustration'
import OrderModal from '@/components/OrderModal'
import { track } from '@/lib/track'
import { useSite } from '@/lib/SiteContext'
import { cuotasOf } from '@/lib/cuotas'
import { CuotasCard, PayChoice, type PayMode } from '@/components/PayOptions'
import AutoScroll from '@/components/AutoScroll'
import WhatsAppFailed from '@/components/WhatsAppFailed'
import { formatARS, formatSize } from '@/lib/format'
import { listPriceOf, offPercent } from '@/lib/pricing'
import { customBg } from '@/lib/productBg'
import { waLink, waProductMessage } from '@/lib/whatsapp'
import { ProductDetailSkeleton } from '@/components/Skeletons'
import { descParagraphs } from '@/lib/productDesc'
import ProductImg from '@/components/ProductImg'

const CODE_ERR = 'Ese código no existe o ya venció. Revisalo e intentá de nuevo.'

export default function ProductoPage() {
  const params = useParams()
  const { products, loading } = useStore()
  const { settings } = useSite()
  const sp = useSearchParams()
  const [payPick, setPayPick] = useState<PayMode>(sp.get('pago') === 'cuotas' ? 'cuotas' : 'split')
  const product = products.find(p => p.id === Number(params.id))
  const [codeInput, setCodeInput] = useState('')
  const [codeError, setCodeError] = useState('')
  const [checking, setChecking] = useState(false)
  const [discount, setDiscount] = useState<{ code: string; percent: number } | null>(null)
  const [idx, setIdx] = useState(0)
  const [open, setOpen] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [touchX, setTouchX] = useState<number | null>(null)
  const [failedMsg, setFailedMsg] = useState<string | null>(null)

  const gallery = useMemo(() => {
    if (!product) return []
    const list = product.images?.filter(Boolean) ?? []
    return list.length ? list : product.image ? [product.image] : []
  }, [product])

  useEffect(() => { setIdx(0); setZoom(false) }, [product?.id])
  useEffect(() => {
    if (!zoom) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoom(false)
      else if (e.key === 'ArrowLeft') setIdx(i => (i - 1 + gallery.length) % gallery.length)
      else if (e.key === 'ArrowRight') setIdx(i => (i + 1) % gallery.length)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [zoom, gallery.length])
  const closeModal = useCallback(() => setOpen(false), [])
  useEffect(() => { if (product) track('ver_figura', { figura: product.name }) }, [product?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open && product) track('abrir_pedi_tu_figura', { figura: product.name }) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const applyCode = async () => {
    if (!codeInput.trim()) return
    setChecking(true); setCodeError('')
    try {
      const res = await fetch('/api/discount', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: codeInput }) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { track('codigo_descuento_invalido'); setCodeError(CODE_ERR); return }
      track('codigo_descuento_aplicado'); setDiscount(data); setCodeInput('')
    } catch {
      setCodeError('No pudimos validar el código. Probá de nuevo en un momento.')
    } finally { setChecking(false) }
  }

  if (loading) return <ProductDetailSkeleton />

  // E5 · figura inexistente o despublicada
  if (!product) {
    return (
      <section className="p-state p-state-page">
        <StateIllustration variant="notfound" />
        <h1 className="p-state-title">Esta figura no existe</h1>
        <p className="p-state-text">Puede que se haya despublicado o que el enlace esté mal. Mirá el resto del catálogo.</p>
        <div className="p-state-actions">
          <Link href="/catalogo" className="s-btn s-btn-primary">Ver catálogo</Link>
          <Link href="/" className="s-btn s-btn-outline">Ir al inicio</Link>
        </div>
      </section>
    )
  }

  const productUrl = () => `${window.location.origin}/producto/${product.id}`

  // E6 · sin cotización USD → ARS
  if (product.priceUnavailable) {
    const msg = `Hola ChillaLabs! Quiero consultar el precio de esta figura: ${product.name} (${product.series}), ${formatSize(product.size)}.`
    return (
      <section className="p-state p-state-page">
        <StateIllustration variant="offline" />
        <h1 className="p-state-title">Precio no disponible</h1>
        <p className="p-state-text">No pudimos traer la cotización del dólar. Por ahora te mostramos el valor en USD y lo confirmamos por WhatsApp.</p>
        <div className="p-alert p-alert-warn">
          <AlertTriangle size={18} aria-hidden />
          <span><strong>{product.name}</strong> · USD {product.priceUsd}</span>
        </div>
        <div className="p-state-actions">
          <a href={waLink(`${msg}\n${typeof window !== 'undefined' ? productUrl() : ''}`)} target="_blank" rel="noopener noreferrer" className="s-btn s-btn-wa"><WhatsAppIcon size={16} /> Consultar el precio</a>
          <Link href="/catalogo" className="s-btn s-btn-outline">Ver el catálogo</Link>
        </div>
      </section>
    )
  }

  const related = products.filter(p => p.id !== product.id && p.category === product.category).slice(0, 4)
  const finalPrice = discount ? Math.round(product.price * (1 - discount.percent / 100)) : product.price
  const deposit = Math.round(finalPrice / 2)
  const cuotas = settings.cuotas?.enabled && product.cuotas ? cuotasOf(finalPrice, settings.cuotas.rate) : null
  const noSplit = !!product.noSplit                    // sin seña: solo pago único o cuotas
  const firstMode: PayMode = noSplit ? 'full' : 'split'
  const pay: PayMode = cuotas && payPick === 'cuotas' ? 'cuotas' : firstMode
  const inCuotas = !!cuotas && pay === 'cuotas'
  const pickPay = (m: PayMode) => { setPayPick(m); track('elegir_forma_pago', { forma_pago: m }) }
  // precio tachado: con código se tacha el precio de lista; si no, el "precio anterior" cargado en el panel
  const was = discount ? product.price : listPriceOf(product)
  const message = () => waProductMessage(product, productUrl(), discount ?? undefined, pay === 'cuotas' && cuotas ? cuotas : undefined, noSplit)
  const multi = gallery.length > 1
  const go = (d: number) => setIdx(i => (i + d + gallery.length) % gallery.length)

  // E4 · WhatsApp no se abrió
  if (failedMsg) return <WhatsAppFailed message={failedMsg} onBack={() => setFailedMsg(null)} />

  return (
    <div className="p-product">
      <div className="p-wrap">
        <div role="navigation" className="p-crumbs" aria-label="Migas de pan">
          <Link href="/catalogo">Catálogo</Link><ChevronRight size={14} /><span>{product.name}</span>
        </div>

        <div className="p-detail">
          <div className="p-gallery">
            <div className="p-photo" style={customBg(product.bg) ? { background: customBg(product.bg) } : !gallery.length && product.bg ? { background: product.bg } : undefined}>
              {gallery.length ? (
                <button type="button" className="p-photo-open" onClick={() => setZoom(true)} aria-label="Ampliar foto">
                  <ProductImg key={gallery[idx]} src={gallery[idx]} alt={product.name} priority widths={[640, 828, 1080, 1200]} sizes="(max-width: 760px) 100vw, 640px" />
                </button>
              ) : <Package size={64} strokeWidth={1.3} />}
              <span className="p-photo-badge"><i />A PEDIDO</span>
              {multi && (
                <>
                  <button type="button" className="p-arrow l" onClick={() => go(-1)} aria-label="Foto anterior"><ChevronLeft size={16} /></button>
                  <button type="button" className="p-arrow r" onClick={() => go(1)} aria-label="Foto siguiente"><ChevronRight size={16} /></button>
                </>
              )}
            </div>
            {multi && (
              <>
                <div className="p-dots">
                  {gallery.map((_, i) => <button key={i} type="button" className={i === idx ? 'on' : ''} onClick={() => setIdx(i)} aria-label={`Foto ${i + 1}`} />)}
                </div>
                <div className="p-thumbs">
                  {gallery.map((src, i) => (
                    <button key={i} type="button" className={i === idx ? 'on' : ''} onClick={() => setIdx(i)} aria-label={`Ver foto ${i + 1}`}><img src={src} alt="" /></button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="p-info">
            <div className="p-title">
              <span className="p-series">{product.series}</span>
              <h1>{product.name}</h1>
            </div>
            {inCuotas ? (
              <div className="p-price p-price-cuotas"><CuotasCard cuotas={cuotas!} noSplit={noSplit} onBack={() => pickPay(firstMode)} /></div>
            ) : (
            <div className="p-price">
              <div className="p-price-main">
                {was && <span className="p-price-old">{formatARS(was)}</span>}
                {formatARS(finalPrice)}
                {was && <span className="p-price-tag">{discount ? discount.percent : offPercent(was, finalPrice)}% OFF</span>}
              </div>
              {noSplit ? (
                cuotas
                  ? <PayChoice deposit={deposit} rest={finalPrice - deposit} cuotas={cuotas} mode={pay} onMode={pickPay} noSplit total={finalPrice} />
                  : <div className="p-price-pay">Lo pagás completo, en un solo pago</div>
              ) : (<>
                <div className="p-price-pay">Pagalo en 1 pago o en 2 pagos</div>
                <div className="p-split">
                  <div className="p-split-a"><span>Seña 50% <em>PARA EMPEZAR</em></span><strong>{formatARS(deposit)}</strong></div>
                  <div className="p-split-b"><span>Resto al finalizar</span><strong>{formatARS(finalPrice - deposit)}</strong></div>
                </div>
              </>)}
            </div>
            )}

            <div>
              {discount ? (
                <div className="p-code-ok">Código <strong>{discount.code}</strong> aplicado
                  <button type="button" onClick={() => setDiscount(null)}>Quitar</button>
                </div>
              ) : (
                <div className={`p-code${codeError ? ' err' : ''}`}>
                  <input value={codeInput} onChange={e => { setCodeInput(e.target.value); setCodeError('') }}
                    onKeyDown={e => { if (e.key === 'Enter') applyCode() }}
                    placeholder="Código de descuento" aria-label="Código de descuento" aria-invalid={!!codeError} />
                  <button type="button" onClick={applyCode} disabled={checking}>{checking ? '...' : 'Aplicar'}</button>
                </div>
              )}
              {codeError && <div className="p-code-err" role="alert"><AlertCircle size={15} aria-hidden />{codeError}</div>}
            </div>

            <div className="p-specs">
              <div><span>Tamaño</span><strong>{formatSize(product.size)}</strong></div>
              <div><span>Plazo</span><strong>{product.wait || 'A confirmar'}</strong></div>
              <div><span>Material</span><strong>100% resina</strong></div>
              <div><span>Acabado</span><strong>Aerógrafo + mano</strong></div>
            </div>

            <div className="p-cta">
              <button type="button" className="s-btn s-btn-wa s-btn-lg s-btn-block" onClick={() => setOpen(true)}>
                <WhatsAppIcon size={18} /> Pedir por WhatsApp
              </button>
            </div>
            <div className="p-about">
              {(product.desc || product.description) && (
                <section>
                  <h3>Sobre esta figura</h3>
                  {descParagraphs(product.desc || product.description).map((t, i) => <p key={i}>{t}</p>)}
                </section>
              )}
              <section>
                <h3>Cómo es el proceso</h3>
                <ol className="p-steps">
                  <li><b>1</b><span>Me escribís por <strong>WhatsApp</strong> y confirmamos el <strong>precio final y el plazo</strong>.</span></li>
                  {inCuotas
                    ? <li><b>2</b><span>Te paso un <strong>QR</strong> y pagás <strong>todo en {cuotas!.count} cuotas</strong> con tarjeta de crédito.</span></li>
                    : noSplit
                      ? <li><b>2</b><span>Abonás el <strong>total</strong> de una sola vez.</span></li>
                      : <li><b>2</b><span>Abonás la <strong>seña del 50%</strong> y reservo tu lugar.</span></li>}
                  <li><b>3</b><span>La hago a mano: <strong>resina, lijado y pintura</strong> con aerógrafo. Te mando fotos del avance.</span></li>
                  {inCuotas || noSplit
                    ? <li><b>4</b><span>Cuando está lista, <strong>te la envío</strong>.</span></li>
                    : <li><b>4</b><span>Cuando está lista, pagás el <strong>50% restante</strong> y te la envío.</span></li>}
                </ol>
              </section>
              <section>
                <h3>Cómo se paga</h3>
                {inCuotas
                  ? <p>Pagás el <strong>total en {cuotas!.count} cuotas</strong> con tarjeta de crédito <strong>Visa</strong> o <strong>Mastercard</strong>, con un <strong>QR</strong> que te paso por WhatsApp. El precio está en pesos al <strong>dólar oficial del día</strong> y se confirma por WhatsApp antes de pagar.</p>
                  : noSplit
                  ? <p>Pagás <strong>todo junto, en un solo pago</strong>{cuotas && <> o <strong>en {cuotas.count} cuotas</strong> con tarjeta de crédito</>}. El precio está en pesos al <strong>dólar oficial del día</strong> y se confirma por WhatsApp antes de pagar. Aceptamos transferencia y los medios que te coordine por WhatsApp.</p>
                  : <p>Podés pagar <strong>todo junto</strong> o en <strong>2 pagos</strong>: la <strong>seña del 50%</strong> para empezar y el <strong>resto al terminar</strong>. El precio está en pesos al <strong>dólar oficial del día</strong> y se confirma por WhatsApp antes de pagar. Aceptamos transferencia y los medios que te coordine por WhatsApp.</p>}
              </section>
            </div>
            <p className="p-note">
              Al tocar el botón se abre WhatsApp con un mensaje listo que incluye esta figura. El precio se calcula en pesos al dólar oficial del día y se confirma por WhatsApp antes de pagar.
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="p-related">
          <div className="p-wrap">
            <h2>Más figuras de {product.category}</h2>
            <AutoScroll className="s-grid p-grid p-related-grid s-snap">{related.map(p => <ProductCard key={p.id} product={p} />)}</AutoScroll>
          </div>
        </section>
      )}

      {zoom && gallery.length > 0 && (
        <div className="p-lightbox" role="dialog" aria-modal="true" aria-label={`Fotos de ${product.name}`} onClick={() => setZoom(false)}>
          <button type="button" className="p-lb-close" onClick={() => setZoom(false)} aria-label="Cerrar"><X size={22} /></button>
          <div className="p-lb-count">{idx + 1} / {gallery.length}</div>
          <div className="p-lb-stage"
            onTouchStart={e => setTouchX(e.touches[0].clientX)}
            onTouchEnd={e => { if (touchX !== null) { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50 && multi) go(dx < 0 ? 1 : -1) } setTouchX(null) }}>
            <img src={gallery[idx]} alt={product.name} onClick={e => e.stopPropagation()} />
          </div>
          {multi && (
            <>
              <button type="button" className="p-lb-nav l" onClick={e => { e.stopPropagation(); go(-1) }} aria-label="Foto anterior"><ChevronLeft size={24} /></button>
              <button type="button" className="p-lb-nav r" onClick={e => { e.stopPropagation(); go(1) }} aria-label="Foto siguiente"><ChevronRight size={24} /></button>
            </>
          )}
        </div>
      )}

      {open && (
        <OrderModal product={product} finalPrice={finalPrice} deposit={deposit} cuotas={cuotas} payMode={pay} onPayMode={pickPay} message={message()}
          onClose={closeModal} onFail={m => { setOpen(false); setFailedMsg(m) }} />
      )}
    </div>
  )
}
