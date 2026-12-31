import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { verifyAdminCookie } from '@/lib/adminAuth'
import { encodeImages } from '@/lib/productImages'

const imageField = (b: { images?: string[]; image?: string }) => encodeImages(Array.isArray(b.images) ? b.images : b.image ? [b.image] : [])

async function isAdmin(req: NextRequest) {
  const session = req.cookies.get('chilla_admin_session')
  if (!session?.value) return false
  return verifyAdminCookie(session.value, process.env.ADMIN_PASSWORD || 'chilla2025')
}

export async function GET(req: NextRequest) {
  if (!await isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await supabaseAdmin.from('products').select('*').order('id')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  if (!await isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const { data, error } = await supabaseAdmin.from('products').insert({
    name: body.name, price: body.price, original_price: body.originalPrice || null,
    category: body.category, type: body.type, series: body.series, size: body.size,
    bg: body.bg, image: imageField(body), description: body.desc || null,
    wait: body.wait || null, stock: body.stock || 0, active: body.active !== false,
    tags: [...(body.cuotas ? ['cuotas'] : []), ...(body.noSplit ? ['sin-seña'] : [])].length ? [...(body.cuotas ? ['cuotas'] : []), ...(body.noSplit ? ['sin-seña'] : [])] : null,
  }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function PUT(req: NextRequest) {
  if (!await isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const { id, ...rest } = body
  // Las marcas "cuotas" y "sin-seña" viven en `tags`; se conservan los demás tags que pudiera haber.
  const { data: cur } = await supabaseAdmin.from('products').select('tags').eq('id', id).single()
  const others = (Array.isArray(cur?.tags) ? cur.tags : []).filter((t: string) => t !== 'cuotas' && t !== 'sin-seña')
  const marks = [...(rest.cuotas ? ['cuotas'] : []), ...(rest.noSplit ? ['sin-seña'] : [])]
  const tags = [...others, ...marks].length ? [...others, ...marks] : null
  const { data, error } = await supabaseAdmin.from('products').update({
    name: rest.name, price: rest.price, original_price: rest.originalPrice || null,
    category: rest.category, type: rest.type, series: rest.series, size: rest.size,
    bg: rest.bg, image: imageField(rest), description: rest.desc || null,
    wait: rest.wait || null, stock: rest.stock || 0, tags,
  }).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// Ocultar / mostrar en la tienda sin borrar la figura.
export async function PATCH(req: NextRequest) {
  if (!await isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id, active } = await req.json()
  if (typeof id !== 'number' || typeof active !== 'boolean') return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  const { error } = await supabaseAdmin.from('products').update({ active }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

// Eliminar definitivamente.
export async function DELETE(req: NextRequest) {
  if (!await isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await req.json()
  const { error } = await supabaseAdmin.from('products').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
