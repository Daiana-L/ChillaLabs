import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { VISOR, isVisorId, sanitizeVisor } from '@/lib/visores'
import { getVisores, removeFrames, saveVisores } from '@/lib/visoresServer'

export const dynamic = 'force-dynamic'
const guard = async (req: NextRequest) => (await isAdminRequest(req)) ? null : NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status })

export async function GET(req: NextRequest) {
  const denied = await guard(req); if (denied) return denied
  const list = await getVisores()
  return NextResponse.json({ visores: [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) })
}

/** Se llama al terminar de subir todas las imágenes: recién ahí el enlace queda activo. */
export async function POST(req: NextRequest) {
  const denied = await guard(req); if (denied) return denied
  const body = await req.json().catch(() => null)
  const visor = sanitizeVisor({ id: body?.id, name: body?.name, bg: VISOR.bg, createdAt: new Date().toISOString() })
  if (!visor) return bad('Falta el nombre.')
  const list = await getVisores()
  if (list.some(v => v.id === visor.id)) return bad('Ese enlace ya existe.')
  await saveVisores([visor, ...list])
  return NextResponse.json({ visor })
}

export async function DELETE(req: NextRequest) {
  const denied = await guard(req); if (denied) return denied
  const id = req.nextUrl.searchParams.get('id')
  if (!isVisorId(id)) return bad('Enlace no válido.')
  const list = await getVisores()
  if (!list.some(v => v.id === id)) return bad('No encontré ese visor.', 404)
  await saveVisores(list.filter(v => v.id !== id))
  await removeFrames(id)
  return NextResponse.json({ ok: true })
}
