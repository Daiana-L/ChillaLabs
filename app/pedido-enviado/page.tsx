import Link from 'next/link'
import { Check, Wallet, Brush, Package } from 'lucide-react'
import StateIllustration from '@/components/StateIllustration'

export const metadata = { title: 'Gracias por contactarte · ChillaLabs' }

const steps = [
  { Icon: Check, title: 'Confirmamos tu pedido', text: 'Precio final y plazos.' },
  { Icon: Wallet, title: 'Coordinamos el pago', text: 'Te paso los datos por WhatsApp.' },
  { Icon: Brush, title: 'Fabricación y pintado', text: 'Resina, pincel y aerógrafo.' },
  { Icon: Package, title: 'Entrega', text: 'Te la enviamos cuando está lista.' },
]

export default function PedidoEnviadoPage() {
  return (
    <div className="p-done">
      <section className="p-done-hero">
        <StateIllustration variant="success" />
        <h1>¡Gracias por contactarte!</h1>
        <p>Pronto te respondemos por WhatsApp para confirmar el precio y los plazos. Así sigue tu pedido:</p>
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
