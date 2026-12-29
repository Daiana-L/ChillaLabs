import { Product } from '@/types'

// "Precio anterior" (tachado): solo cuenta si es mayor que el precio actual.
export const listPriceOf = (p: Product): number | undefined =>
  p.originalPrice && !p.priceUnavailable && p.originalPrice > p.price ? p.originalPrice : undefined

export const offPercent = (was: number, now: number): number => Math.max(0, Math.round((1 - now / was) * 100))
