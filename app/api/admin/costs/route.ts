import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { readJson, writeJson } from '@/lib/siteServer'
import { sanitizeCosts } from '@/lib/costs'

// Valores por defecto de la calculadora de presupuesto (Supabase Storage, carpeta "costs").
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(sanitizeCosts(await readJson<unknown>('costs')))
}

export async function PUT(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  const clean = sanitizeCosts(body)
  try {
    await writeJson('costs', clean, 20)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar' }, { status: 500 })
  }
  return NextResponse.json(clean)
}
