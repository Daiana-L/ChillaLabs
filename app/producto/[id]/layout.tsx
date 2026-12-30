import type { Metadata } from 'next'
import { getPublicCatalog } from '@/lib/publicProducts'
import { SITE_URL } from '@/lib/siteUrl'
import { formatSize } from '@/lib/format'
import type { Product } from '@/types'
import { googleSnippet } from '@/lib/productDesc'

async function findProduct(id: string): Promise<Product | undefined> {
  const catalog = await getPublicCatalog()
  return catalog?.products.find(p => String(p.id) === id)
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const p = await findProduct(id)
  if (!p) return { title: 'Figura no encontrada', robots: { index: false, follow: true } }
  const quien = [p.name, p.series].filter(Boolean).join(' · ')
  const base = googleSnippet(p.description) || `Figura de ${p.name}${p.series ? ` (${p.series})` : ''} en resina, pintada a mano y con aerógrafo${p.size ? `, ${formatSize(p.size)}` : ''}. Hecha a pedido en Argentina.`
  const description = clip((base.length <= 135 ? `${base} Pedila por WhatsApp.` : base).replace(/\s+/g, ' '), 158)
  const title = `${quien} – figura en resina hecha a mano`
  return {
    title, description,
    alternates: { canonical: `/producto/${p.id}` },
    openGraph: { type: 'website', locale: 'es_AR', siteName: 'ChillaLabs', title, description, url: `/producto/${p.id}`, images: p.image ? [{ url: p.image, alt: `${p.name} – figura en resina` }] : [{ url: '/og-default.png', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, description, images: p.image ? [p.image] : ['/og-default.png'] },
  }
}

export default async function ProductoLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = await findProduct(id)
  // Datos estructurados de producto: Google puede mostrar foto, precio y disponibilidad en los resultados.
  const jsonLd = p && !p.priceUnavailable ? {
    '@context': 'https://schema.org', '@type': 'Product',
    name: p.name, description: p.description || `Figura de ${p.name}${p.series ? ` (${p.series})` : ''} en resina, pintada a mano.`,
    image: (p.images?.length ? p.images : p.image ? [p.image] : []),
    brand: { '@type': 'Brand', name: 'ChillaLabs' }, category: p.category, material: 'Resina',
    url: `${SITE_URL}/producto/${p.id}`,
    offers: {
      '@type': 'Offer', url: `${SITE_URL}/producto/${p.id}`, priceCurrency: 'ARS', price: p.price,
      availability: p.type === 'stock' && (p.stock ?? 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
      itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: 'ChillaLabs' },
    },
  } : null
  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      {children}
    </>
  )
}
