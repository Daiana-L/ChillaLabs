import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { getDolarOficial } from '@/lib/dolar'
import { decodeImages } from '@/lib/productImages'
import { splitFrame } from '@/lib/coverFrame'

// Productos públicos: se guardan en USD y se publican en ARS al dólar oficial.
export async function GET(req: Request) {
  const dolar = await getDolarOficial()
  // ?fallback=1: sin cotización devuelve igual el catálogo en USD (price = 0, priceUnavailable) en vez de 503.
  const fallback = new URL(req.url).searchParams.get('fallback') === '1'
  if (!dolar && !fallback) {
    return NextResponse.json({ error: 'No se pudo obtener la cotización del dólar' }, { status: 503 })
  }

  const { data, error } = await supabaseAdmin
    .from('products').select('*').eq('active', true).order('id')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const products = data.map(row => {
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
   }
  })

  return NextResponse.json({ rate: dolar?.rate ?? null, updatedAt: dolar?.updatedAt ?? null, products })
}
