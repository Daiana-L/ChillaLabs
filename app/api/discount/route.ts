import { NextRequest, NextResponse } from 'next/server'
import { getDiscounts } from '@/lib/siteServer'
import { isDiscountUsable } from '@/lib/site'

// Valida un código de descuento (público). No expone la lista de códigos.
export async function POST(req: NextRequest) {
  const { code } = await req.json().catch(() => ({ code: '' }))
  const wanted = String(code || '').trim().toUpperCase()
  if (!wanted) return NextResponse.json({ error: 'Ingresá un código' }, { status: 400 })
  const found = (await getDiscounts()).find(d => d.code === wanted && isDiscountUsable(d))
  if (!found) return NextResponse.json({ error: 'Código no válido' }, { status: 404 })
  return NextResponse.json({ code: found.code, percent: found.percent })
}
