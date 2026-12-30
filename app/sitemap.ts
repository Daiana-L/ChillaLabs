import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/siteUrl'
import { getPublicCatalog } from '@/lib/publicProducts'
import { seriesOf } from '@/lib/series'

export const dynamic = 'force-dynamic'

// Lista de páginas para Google: las fijas y una por cada figura publicada (se actualiza sola al subir figuras desde el panel).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const fijas: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/catalogo`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/personalizada`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/como-pedir`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/sobre-mi`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/contacto`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ]
  const catalog = await getPublicCatalog()
  const figuras: MetadataRoute.Sitemap = (catalog?.products ?? []).map(p => ({
    url: `${SITE_URL}/producto/${p.id}`, lastModified: now, changeFrequency: 'weekly', priority: 0.8,
    images: p.image ? [p.image] : undefined,
  }))
  const series: MetadataRoute.Sitemap = seriesOf(catalog?.products ?? []).map(s => ({
    url: `${SITE_URL}/serie/${s.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.7,
  }))
  return [...fijas, ...series, ...figuras]
}
