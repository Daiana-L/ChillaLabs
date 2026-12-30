import { NextResponse } from 'next/server'
import { getDolarOficial } from '@/lib/dolar'
import { loadPublicCatalog } from '@/lib/publicProducts'

// Productos públicos: se guardan en USD y se publican en ARS al dólar oficial.
export async function GET(req: Request) {
  // ?fallback=1: sin cotización devuelve igual el catálogo en USD (price = 0, priceUnavailable) en vez de 503.
  const fallback = new URL(req.url).searchParams.get('fallback') === '1'
  if (!fallback && !(await getDolarOficial())) {
    return NextResponse.json({ error: 'No se pudo obtener la cotización del dólar' }, { status: 503 })
  }
  try {
    const { rate, updatedAt, products } = await loadPublicCatalog()
    return NextResponse.json({ rate, updatedAt, products })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
