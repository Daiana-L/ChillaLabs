import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { verifyAdminCookie } from '@/lib/adminAuth'

const BUCKET = 'products'
const MAX_BYTES = 4 * 1024 * 1024
const EXT: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
}

export async function POST(req: NextRequest) {
  const session = req.cookies.get('chilla_admin_session')
  if (!session?.value || !await verifyAdminCookie(session.value, process.env.ADMIN_PASSWORD || 'chilla2025')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const form = await req.formData()
  const file = form.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Falta el archivo' }, { status: 400 })
  const ext = EXT[file.type]
  if (!ext) return NextResponse.json({ error: 'Formato no válido (PNG, JPG, WEBP o GIF)' }, { status: 400 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'La imagen supera los 4 MB' }, { status: 400 })

  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabaseAdmin.storage.from(BUCKET)
    .upload(path, await file.arrayBuffer(), { contentType: file.type, cacheControl: '31536000' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path)
  return NextResponse.json({ url: data.publicUrl })
}
