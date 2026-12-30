import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPublicCatalog } from '@/lib/publicProducts'
import { seriesOf, inSerie } from '@/lib/series'
import { SITE_URL } from '@/lib/siteUrl'
import ProductCard from '@/components/ProductCard'
import InfoCta from '@/components/InfoCta'
import { waLink } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'

async function load(slug: string) {
  const catalog = await getPublicCatalog()
  const serie = seriesOf(catalog?.products ?? []).find(s => s.slug === slug)
  if (!serie) return null
  return { serie, products: (catalog?.products ?? []).filter(p => inSerie(p, serie.name)), others: seriesOf(catalog?.products ?? []).filter(s => s.slug !== slug).slice(0, 8) }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const data = await load(slug)
  if (!data) return { title: 'Serie no encontrada', robots: { index: false, follow: true } }
  const { serie, products } = data
  const title = `Figuras de ${serie.name} en resina, hechas a mano | ChillaLabs`
  const description = `${products.length === 1 ? 'Figura' : `${products.length} figuras`} de ${serie.name} en resina, pintadas a mano y con aerógrafo. Hechas a pedido en Argentina. ¿Querés otro personaje? Te la hacemos personalizada.`
  return {
    title, description,
    alternates: { canonical: `/serie/${slug}` },
    openGraph: { type: 'website', locale: 'es_AR', siteName: 'ChillaLabs', title, description, url: `/serie/${slug}`, images: [{ url: products.find(p => p.image)?.image || '/og-default.png' }] },
  }
}

export default async function SeriePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await load(slug)
  if (!data) notFound()
  const { serie, products, others } = data
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Figuras de ${serie.name}`, url: `${SITE_URL}/serie/${slug}`,
    mainEntity: { '@type': 'ItemList', itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/producto/${p.id}`, name: p.name })) },
  }
  return (
    <div className="p-catalog">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <section className="p-band">
        <div className="p-band-in">
          <div className="p-band-title">
            <h1>{serie.name}</h1>
            <p>{products.length === 1 ? '1 figura' : `${products.length} figuras`} · 100% resina · pintadas a mano · hechas a pedido</p>
          </div>
        </div>
      </section>
      <section className="p-body">
        <div className="s-grid p-grid">{products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}</div>
        <p className="sr-note">
          ¿No está el personaje que buscás de {serie.name}? <a href={waLink(`Hola ChillaLabs! Quiero encargar una figura personalizada de ${serie.name}. Te cuento la idea:`)} target="_blank" rel="noopener noreferrer">Escribinos por WhatsApp</a> o <Link href="/personalizada">completá el pedido</Link> y la hacemos a pedido.
        </p>
        {others.length > 0 && (
          <div className="sr-others" role="navigation" aria-label="Otras series">
            <h2>Otras series</h2>
            <div>{others.map(s => <Link key={s.slug} href={`/serie/${s.slug}`}>{s.name} <span>{s.count}</span></Link>)}</div>
          </div>
        )}
      </section>
      <InfoCta />
    </div>
  )
}
