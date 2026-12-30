import ComoPedirView from '@/components/ComoPedirView'

export const metadata = {
  title: 'Cómo pedir una figura en resina a pedido',
  description: 'Así pedís tu figura (del catálogo o personalizada) en ChillaLabs: escribís por WhatsApp, pagás la seña del 50% (o todo en 3 cuotas con tarjeta), la hacemos a mano y te la enviamos a todo el país.',
  alternates: { canonical: '/como-pedir' },
}

export default function ComoPedirPage() {
  return <ComoPedirView />
}
