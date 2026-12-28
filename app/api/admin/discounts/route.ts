import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { getDiscounts, saveDiscounts } from '@/lib/siteServer'
import { Discount } from '@/lib/site'

export async function GET(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await getDiscounts())
}

export async function PUT(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const list = await req.json() as Discount[]
  if (!Array.isArray(list)) return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  const clean = list
    .map(d => ({ ...d, code: String(d.code || '').trim().toUpperCase(), percent: Math.min(100, Math.max(0, Number(d.percent) || 0)) }))
    .filter(d => d.code)
  if (new Set(clean.map(d => d.code)).size !== clean.length) {
    return NextResponse.json({ error: 'Hay códigos repetidos' }, { status: 400 })
  }
  try {
    await saveDiscounts(clean)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
