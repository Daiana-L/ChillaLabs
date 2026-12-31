import { Suspense } from 'react'
import OpinarView from '@/components/OpinarView'

// Página para clientes que ya recibieron su figura: no se indexa en Google ni está en los menús, se comparte por link.
export const metadata = {
  title: 'Dejá tu opinión | ChillaLabs',
  description: 'Contanos cómo te fue con tu figura de ChillaLabs.',
  robots: { index: false, follow: false },
}

export default function OpinarPage() {
  return <Suspense fallback={null}><OpinarView /></Suspense>
}
