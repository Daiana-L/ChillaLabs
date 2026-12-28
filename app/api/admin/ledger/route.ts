import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { getLedger, upsertOrder, deleteOrder } from '@/lib/ledgerServer'
import { sanitizeOrder } from '@/lib/ledger'

export async function GET(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try { return NextResponse.json(await getLedger()) }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo leer' }, { status: 500 }) }
}

// POST { op: 'upsert', order } | { op: 'delete', id } → devuelve la lista actualizada.
export async function POST(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  try {
    if (body?.op === 'upsert') {
      const order = sanitizeOrder(body.order)
      if (!order) return NextResponse.json({ error: 'Faltan datos: poné el nombre del cliente y la figura.' }, { status: 400 })
      return NextResponse.json(await upsertOrder(order))
    }
    if (body?.op === 'delete' && typeof body.id === 'string') return NextResponse.json(await deleteOrder(body.id))
    return NextResponse.json({ error: 'Operación inválida' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar' }, { status: 500 })
  }
}
