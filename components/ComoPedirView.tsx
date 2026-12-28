'use client'
import { useEffect, useState } from 'react'
import { Sparkles, Tag, Package, Info, WifiOff } from 'lucide-react'
import WhatsAppIcon from './WhatsAppIcon'
import InfoCta from './InfoCta'
import { rich } from '@/lib/rich'

const STEPS = [
  { Icon: Sparkles, title: 'Elegí tu figura', text: 'Mirá el **catálogo** o contanos tu idea.' },
  { Icon: null, title: 'Escribinos por WhatsApp', text: 'El mensaje ya lleva el link de la figura.' },
  { Icon: Tag, title: 'Seña del 50%', text: 'Reservás tu lugar. **El resto al terminar.**' },
  { Icon: Package, title: 'La hacemos y te la enviamos', text: 'Resina, pincel y aerógrafo, una por vez.' },
]

export default function ComoPedirView() {
  const [offline, setOffline] = useState(false)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    setOffline(!navigator.onLine)
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  const retry = () => {
    setChecking(true)
    setTimeout(() => { setOffline(!navigator.onLine); setChecking(false) }, 600)
  }

  return (
    <>
      {offline && (
        <div className="i-wrap i-alert-top">
          <div className="i-alert i-alert-warn" role="status">
            <WifiOff size={20} />
            <div><strong>Sin conexión</strong><p>Mostramos la última versión guardada de esta página.</p></div>
          </div>
        </div>
      )}
      <header className="i-head i-wrap">
        <h1>Cómo pedir</h1>
        <p>Todas las figuras se hacen a pedido, una por una.</p>
      </header>
      <section className="i-wrap i-body">
        <div className="i-steps">
          {STEPS.map((s, i) => (
            <div className="i-step" key={s.title}>
              <div className="i-step-top">
                <span className="i-step-ic">{s.Icon ? <s.Icon size={22} /> : <WhatsAppIcon size={22} />}</span>
                <span className="i-step-n">{i + 1}</span>
              </div>
              <h3>{s.title}</h3>
              <p>{rich(s.text)}</p>
            </div>
          ))}
        </div>
        <div className="i-alert i-alert-info">
          <Info size={20} />
          <div><strong>Pagás en 1 o 2 veces</strong><p><strong>Seña del 50%</strong> para empezar y el resto al terminar. Todo se coordina por WhatsApp.</p></div>
        </div>
        {offline && (
          <button type="button" className="s-btn s-btn-primary i-retry" onClick={retry} disabled={checking}>
            {checking ? 'Reintentando…' : 'Reintentar conexión'}
          </button>
        )}
      </section>
      <InfoCta />
    </>
  )
}
