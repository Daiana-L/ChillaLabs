'use client'
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react'
import { Product } from '@/types'
import { DEMO_PRODUCTS, DEMO_RATE } from '@/lib/demoProducts'

interface StoreContextType {
  products: Product[]   // precios (price) ya en ARS
  rate: number | null   // ARS por USD (dólar oficial)
  loading: boolean
  error: boolean
  rateMissing: boolean  // hay catálogo pero sin cotización del dólar (price = 0, priceUnavailable)
  refetch: () => Promise<void>
  usdToArs: (usd: number) => number
}

const StoreContext = createContext<StoreContextType | null>(null)

// `initial`: catálogo ya leído en el servidor. Así las figuras viajan en el HTML (Google y el primer pintado las ven sin esperar a JavaScript).
export function StoreProvider({ children, initial }: { children: ReactNode; initial?: { rate: number | null; products: Product[] } | null }) {
  const [products, setProducts] = useState<Product[]>(initial?.products ?? [])
  const [rate, setRate] = useState<number | null>(initial?.rate ?? null)
  const [loading, setLoading] = useState(!initial)
  const [error, setError] = useState(false)
  const [rateMissing, setRateMissing] = useState(initial ? !initial.rate : false)

  const load = useCallback(async () => {
    if (process.env.NEXT_PUBLIC_DEMO_PRODUCTS === 'true') {
      setProducts(DEMO_PRODUCTS); setRate(DEMO_RATE); setRateMissing(false); setError(false); setLoading(false)
      return
    }
    try {
      let res = await fetch('/api/products')
      // Sin cotización la API responde 503: pedimos el catálogo igual, en USD.
      if (res.status === 503) res = await fetch('/api/products?fallback=1')
      if (!res.ok) throw new Error(String(res.status))
      const data = await res.json()
      setProducts(data.products)
      setRate(data.rate ?? null)
      setRateMissing(!data.rate)
      setError(false)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const refetch = useCallback(async () => { setLoading(true); await load() }, [load])

  useEffect(() => {
    load()
    const t = setInterval(load, 30 * 60 * 1000)
    return () => clearInterval(t)
  }, [load])

  const usdToArs = (usd: number) => Math.round(usd * (rate ?? 0))

  return (
    <StoreContext.Provider value={{ products, rate, loading, error, rateMissing, refetch, usdToArs }}>
      {children}
    </StoreContext.Provider>
  )
}

export const useStore = () => {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
