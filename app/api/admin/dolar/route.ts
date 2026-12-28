import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { getDolarOficial } from '@/lib/dolar'

// Cotización del dólar oficial para el resumen del panel.
export async function GET(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const d = await getDolarOficial()
  if (!d) return NextResponse.json({ error: 'No se pudo obtener la cotización' }, { status: 503 })
  return NextResponse.json(d)
}
