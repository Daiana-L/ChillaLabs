'use client'
import { useState } from 'react'
import { Instagram, Clock, XCircle } from 'lucide-react'
import WhatsAppIcon from './WhatsAppIcon'
import InfoCta from './InfoCta'
import { waLink, WA_GENERAL_MESSAGE } from '@/lib/whatsapp'

const IG_URL = 'https://www.instagram.com/chilla_labs/'
const IG_USER = '@chilla_labs'

export default function ContactoView() {
  const [igFailed, setIgFailed] = useState(false)
  const [copied, setCopied] = useState(false)

  const openInstagram = () => {
    let w: Window | null = null
    try { w = window.open(IG_URL, '_blank', 'noopener,noreferrer') } catch { w = null }
    // Con noopener algunos navegadores devuelven null aun si abrió; reintentamos sin noopener para detectar bloqueo.
    if (!w) {
      try { w = window.open(IG_URL, '_blank') } catch { w = null }
    }
    if (!w) setIgFailed(true)
  }

  const copyUser = async () => {
    try {
      await navigator.clipboard.writeText(IG_USER)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      <header className="i-head i-wrap">
        <h1>Contacto</h1>
        <p>Respondemos por WhatsApp, normalmente el mismo día.</p>
      </header>
      <section className="i-wrap i-body">
        {igFailed && (
          <div className="i-alert i-alert-error" role="alert">
            <XCircle size={20} />
            <div><strong>No se pudo abrir Instagram</strong><p>Tu navegador bloqueó el enlace. Copiá el usuario y buscanos desde la app.</p></div>
          </div>
        )}
        <div className="i-contact-row">
          <div className="i-card">
            <div className="i-card-t">
              <span className="i-card-ic i-ic-wa"><WhatsAppIcon size={26} /></span>
              <div><h3>WhatsApp</h3><p>+54 9 11 2639-4330</p></div>
            </div>
            <a className="s-btn s-btn-wa i-full" href={waLink(WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon size={18} /> Escribinos
            </a>
          </div>
          <div className="i-card">
            <div className="i-card-t">
              <span className="i-card-ic i-ic-ig"><Instagram size={26} /></span>
              <div><h3>Instagram</h3><p>{IG_USER}</p></div>
            </div>
            {igFailed ? (
              <>
                <button type="button" className="s-btn s-btn-primary i-full" onClick={copyUser}>
                  {copied ? '¡Usuario copiado!' : 'Copiar usuario'}
                </button>
                <a className="s-btn s-btn-wa i-full" href={waLink(WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon size={18} /> Mejor escribinos por WhatsApp
                </a>
              </>
            ) : (
              <a className="s-btn s-btn-outline i-full" href={IG_URL} target="_blank" rel="noopener noreferrer"
                onClick={e => { e.preventDefault(); openInstagram() }}>
                Ver trabajos
              </a>
            )}
          </div>
        </div>
        <div className="i-card i-hours">
          <span className="i-card-ic i-ic-clock"><Clock size={24} /></span>
          <div><h3>Horario</h3><p>Lunes a sábado, 10 a 20 h</p></div>
        </div>
      </section>
      <InfoCta />
    </>
  )
}
