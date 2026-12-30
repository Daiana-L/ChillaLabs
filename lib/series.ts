import type { Product } from '@/types'

/** "Hollow Knight: Silksong" → "hollow-knight-silksong" (sin tildes ni símbolos; se usa en la dirección de la página). */
export function slugify(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export interface SerieInfo { name: string; slug: string; count: number }

/** Series con al menos una figura. Se agrupan sin distinguir mayúsculas ni tildes; la más repetida da el nombre que se muestra. */
export function seriesOf(products: Product[]): SerieInfo[] {
  const map = new Map<string, { names: Map<string, number>; count: number }>()
  for (const p of products) {
    const name = (p.series || '').trim()
    const slug = slugify(name)
    if (!slug) continue
    const e = map.get(slug) ?? { names: new Map(), count: 0 }
    e.count++; e.names.set(name, (e.names.get(name) ?? 0) + 1)
    map.set(slug, e)
  }
  return [...map.entries()]
    .map(([slug, e]) => ({ slug, count: e.count, name: [...e.names.entries()].sort((a, b) => b[1] - a[1])[0][0] }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'))
}

/** ¿La figura es de esa serie? (mismo criterio que arma las páginas: sin mayúsculas ni tildes). */
export const inSerie = (p: Product, serie: string) => slugify(p.series || '') === slugify(serie)
