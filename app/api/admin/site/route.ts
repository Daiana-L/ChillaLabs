import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { getSiteContent, saveSiteContent } from '@/lib/siteServer'
import { SiteContent } from '@/lib/site'

export async function GET(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await getSiteContent(true))
}

export async function PUT(req: NextRequest) {
  if (!await isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json() as SiteContent
  if (!body?.settings || !Array.isArray(body.home)) return NextResponse.json({ error: 'Contenido inválido' }, { status: 400 })
  try {
    await saveSiteContent(body)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo guardar' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
