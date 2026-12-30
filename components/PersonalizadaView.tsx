'use client'
import { useState } from 'react'
import { ImagePlus } from 'lucide-react'
import WhatsAppIcon from './WhatsAppIcon'
import { waLink } from '@/lib/whatsapp'
import { track } from '@/lib/track'

const TAMANOS = ['No sé, aconsejame', 'Chica (hasta 15 cm)', 'Mediana (15 a 25 cm)', 'Grande (más de 25 cm)']

/** Pedido de figura personalizada: arma el mensaje y lo manda por WhatsApp (no se guarda nada en el servidor). */
export default function PersonalizadaView() {
  const [personaje, setPersonaje] = useState('')
  const [serie, setSerie] = useState('')
  const [tamano, setTamano] = useState(TAMANOS[0])
  const [detalles, setDetalles] = useState('')
  const [nombre, setNombre] = useState('')
  const [fotos, setFotos] = useState(true)

  const ok = personaje.trim().length > 1
  const mensaje = [
    'Hola ChillaLabs! Quiero encargar una figura personalizada.',
    `Personaje: ${personaje.trim()}`,
    serie.trim() && `Serie o juego: ${serie.trim()}`,
    `Tamaño: ${tamano}`,
    detalles.trim() && `Detalles: ${detalles.trim()}`,
    fotos && 'Te paso imágenes de referencia por acá.',
    nombre.trim() && `Soy ${nombre.trim()}.`,
  ].filter(Boolean).join('\n')

  return (
    <>
      <header className="i-head i-wrap">
        <h1>Pedí tu figura personalizada</h1>
        <p>Contanos qué personaje querés. Al enviar se abre WhatsApp con tu pedido listo y seguimos ahí.</p>
      </header>
      <section className="i-wrap i-body">
        <div className="i-card pz-card">
          <div className="pz-grid">
            <label className="pz-f pz-full"><span>¿Qué personaje querés? *</span>
              <input value={personaje} onChange={e => setPersonaje(e.target.value)} placeholder="Ej: Frieren" maxLength={80} autoComplete="off" /></label>
            <label className="pz-f"><span>Serie o juego</span>
              <input value={serie} onChange={e => setSerie(e.target.value)} placeholder="Ej: Frieren: Más allá del final del viaje" maxLength={80} autoComplete="off" /></label>
            <label className="pz-f"><span>Tamaño</span>
              <select value={tamano} onChange={e => setTamano(e.target.value)}>{TAMANOS.map(t => <option key={t}>{t}</option>)}</select></label>
            <label className="pz-f pz-full"><span>Detalles (pose, colores, accesorios…)</span>
              <textarea rows={3} value={detalles} onChange={e => setDetalles(e.target.value)} placeholder="Contanos todo lo que se te ocurra" maxLength={500} /></label>
            <label className="pz-f"><span>Tu nombre (opcional)</span>
              <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Para saludarte por nombre" maxLength={40} autoComplete="given-name" /></label>
            <label className="pz-check"><input type="checkbox" checked={fotos} onChange={e => setFotos(e.target.checked)} />
              <ImagePlus size={16} aria-hidden /> Te paso imágenes de referencia por el chat</label>
          </div>
          <a className="s-btn s-btn-wa i-full" href={ok ? waLink(mensaje) : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ok}
            onClick={e => { if (!ok) { e.preventDefault(); return } track('pedido_personalizado_enviado', { tamano_pedido: tamano }) }}>
            <WhatsAppIcon size={18} /> Enviar mi pedido por WhatsApp
          </a>
          {!ok && <p className="pz-hint">Escribí el personaje para poder enviarlo.</p>}
          <p className="pz-hint">Es un pedido sin compromiso: te respondemos con el precio y el plazo. Las fotos de referencia las mandás directo en el chat.</p>
        </div>
      </section>
    </>
  )
}
