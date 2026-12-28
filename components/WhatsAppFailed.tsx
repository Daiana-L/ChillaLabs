'use client'
import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import StateIllustration from '@/components/StateIllustration'
import { WHATSAPP_NUMBER } from '@/lib/whatsapp'

/** E4 · "No se abrió WhatsApp": copiar el mensaje o abrir WhatsApp Web. */
export default function WhatsAppFailed({ message, onBack }: { message: string; onBack?: () => void }) {
  const [copied, setCopied] = useState(false)
  const webUrl = `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(message)}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = message; document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch { /* noop */ }
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <section className="p-state p-state-page">
      <StateIllustration variant="warning" />
      <h1 className="p-state-title">No se abrió WhatsApp</h1>
      <p className="p-state-text">No encontramos la app en este dispositivo. Podés copiar el mensaje o abrir WhatsApp Web.</p>
      <div className="p-alert p-alert-err" role="alert">
        <AlertCircle size={18} aria-hidden />
        <span>{message.length > 110 ? message.slice(0, 110).trim() + '…' : message}</span>
      </div>
      <div className="p-state-actions">
        <button type="button" className="s-btn s-btn-primary" onClick={copy}>{copied ? '¡Copiado!' : 'Copiar mensaje'}</button>
        <a href={webUrl} target="_blank" rel="noopener noreferrer" className="s-btn s-btn-outline">Abrir WhatsApp Web</a>
      </div>
      {onBack
        ? <button type="button" className="p-linkbtn" onClick={onBack}>Volver a la figura</button>
        : <Link href="/catalogo" className="p-linkbtn">Volver al catálogo</Link>}
    </section>
  )
}
