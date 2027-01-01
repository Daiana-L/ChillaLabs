import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { isFrameName, isVisorId } from '@/lib/visores'
import { uploadFrame } from '@/lib/visoresServer'

export const dynamic = 'force-dynamic'
const MAX_BYTES = 2 * 1024 * 1024

/** Sube UNA imagen del visor (el navegador manda de a una para no pasar el límite de tamaño). */
export async function POST(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const form = await req.formData().catch(() => null)
  const id = form?.get('id'), name = form?.get('name'), file = form?.get('file')
  if (!isVisorId(id) || !isFrameName(name) || !(file instanceof File)) return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400 })
  if (file.type !== 'image/jpeg' || file.size > MAX_BYTES) return NextResponse.json({ error: 'La imagen no es válida o pesa más de 2 MB.' }, { status: 400 })
  try { await uploadFrame(id, name, await file.arrayBuffer()) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo subir.' }, { status: 500 }) }
  return NextResponse.json({ ok: true })
}
