import { notFound } from 'next/navigation'
import VisorPublic from '@/components/VisorPublic'
import { isVisorId } from '@/lib/visores'
import { getVisor, visorBaseUrl } from '@/lib/visoresServer'

// Enlace privado para que un cliente vea cómo quedó su figura: no se indexa y no lleva el STL, solo imágenes.
export const metadata = { title: 'Vista 360° | ChillaLabs', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function VisorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!isVisorId(slug)) notFound()
  const visor = await getVisor(slug)
  if (!visor) notFound()
  return <VisorPublic visor={visor} base={visorBaseUrl(visor.id)} />
}
