import type { Metadata } from 'next'
import PersonalizadaView from '@/components/PersonalizadaView'

export const metadata: Metadata = {
  title: 'Pedí tu figura personalizada en resina | ChillaLabs',
  description: 'Contanos qué personaje querés y te hacemos tu figura en resina, pintada a mano y con aerógrafo, a pedido en Argentina. Completá el pedido y seguimos por WhatsApp.',
  alternates: { canonical: '/personalizada' },
}

export default function PersonalizadaPage() {
  return <PersonalizadaView />
}
