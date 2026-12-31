import { unstable_cache } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { getDolarOficial } from '@/lib/dolar'
import { decodeImages } from '@/lib/productImages'
import { splitFrame } from '@/lib/coverFrame'
import type { Product } from '@/types'

export interface PublicCatalog { rate: number | null; updatedAt: string | null; products: Product[] }

/** Catálogo público (figuras activas) con el precio ya convertido a pesos al dólar oficial. Lo usan la API, el layout (HTML con las figuras) y el sitemap. */
export async function loadPublicCatalog(): Promise<PublicCatalog> {
  const dolar = await getDolarOficial()
  const { data, error } = await supabaseAdmin.from('products').select('*').eq('active', true).order('id')
  if (error) throw new Error(error.message)

  const products = (data ?? []).map(row => {
    const raw = decodeImages(row.image)
    const imgs = raw.map(u => splitFrame(u).src)
    const cover = raw[0] ? splitFrame(raw[0]).frame : undefined
    return {
      id: row.id,
      name: row.name,
      series: row.series,
      category: row.category,
      type: row.type,
      size: row.size,
      bg: row.bg || '',
      cuotas: Array.isArray(row.tags) && row.tags.includes('cuotas') ? true : undefined,
      noSplit: Array.isArray(row.tags) && row.tags.includes('sin-seña') ? true : undefined,
      image: imgs[0] || undefined,
      images: imgs.length > 1 ? imgs : undefined,
      cover,
      description: row.description || undefined,
      desc: row.description || undefined,
      wait: row.wait || undefined,
      stock: row.stock || 0,
      priceUsd: Number(row.price),
      price: dolar ? Math.round(Number(row.price) * dolar.rate) : 0,
      priceUnavailable: dolar ? undefined : true,
      originalPrice: row.original_price && dolar ? Math.round(Number(row.original_price) * dolar.rate) : undefined,
    } as Product
  })
  return { rate: dolar?.rate ?? null, updatedAt: dolar?.updatedAt ?? null, products }
}

/** Igual que la anterior pero guardada 60 s, para que cada visita no consulte la base. Si falla devuelve null (el cliente carga igual por la API). */
export const getPublicCatalog = unstable_cache(
  async (): Promise<PublicCatalog | null> => { try { return await loadPublicCatalog() } catch (e) { console.error('getPublicCatalog:', e); return null } },
  ['public-catalog'],
  { revalidate: 60, tags: ['products'] },
)
