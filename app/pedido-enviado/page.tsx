import Link from 'next/link'
import { Check, Tag, Brush, Package } from 'lucide-react'
import StateIllustration from '@/components/StateIllustration'

export const metadata = { title: 'Cómo sigue tu pedido · ChillaLabs' }

const steps = [
  { Icon: Check, title: 'Confirmamos tu pedido', text: 'Precio final y plazos.' },
  { Icon: Tag, title: 'Seña del 50%', text: 'Reservás tu lugar en la cola.' },
  { Icon: Brush, title: 'Fabricación y pintado', text: 'Resina, pincel y aerógrafo.' },
  { Icon: Package, title: 'Entrega y saldo', text: 'Pagás el resto y lo enviamos.' },
]

export default function PedidoEnviadoPage() {
  return (
    <div className="p-done">
      <section className="p-done-hero">
        <StateIllustration variant="success" />
        <h1>¡Listo! Ya hablamos por WhatsApp</h1>
        <p>Te respondemos para confirmar el precio y empezar. Así sigue tu pedido:</p>
      </section>
      <section className="p-done-body">
        <ol className="p-timeline">
          {steps.map(({ Icon, title, text }) => (
            <li key={title} className="p-tl-card">
              <span className="p-tl-ico"><Icon size={17} aria-hidden /></span>
              <div><h2>{title}</h2><p>{text}</p></div>
            </li>
          ))}
        </ol>
        <Link href="/catalogo" className="s-btn s-btn-primary">Volver al catálogo</Link>
      </section>
    </div>
  )
}
