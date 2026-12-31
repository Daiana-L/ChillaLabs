import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/adminGuard'
import { Review, newReviewId } from '@/lib/reviews'
import { getReviews, removeReviewPhotos, sanitizeReview, saveReviews } from '@/lib/reviewsServer'

export const dynamic = 'force-dynamic'

const guard = async (req: NextRequest) => (await isAdminRequest(req)) ? null : NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status })
const byNewest = (a: Review, b: Review) => b.createdAt.localeCompare(a.createdAt)

export async function GET(req: NextRequest) {
  const denied = await guard(req); if (denied) return denied
  const list = await getReviews()
  if (req.nextUrl.searchParams.get('count')) return NextResponse.json({ pending: list.filter(r => r.status === 'pending').length })
  return NextResponse.json({ reviews: [...list].sort(byNewest) })
}

/** Cargar a mano una opinión (por ejemplo un comentario que te llegó por WhatsApp). */
export async function POST(req: NextRequest) {
  const denied = await guard(req); if (denied) return denied
  const body = await req.json().catch(() => null)
  const review = sanitizeReview({ ...body, id: newReviewId(), source: 'manual', status: body?.status === 'hidden' ? 'hidden' : 'approved', createdAt: new Date().toISOString() })
  if (!review) return bad('Falta el nombre o el comentario.')
  await saveReviews([review, ...await getReviews()])
  return NextResponse.json({ review })
}

export async function PATCH(req: NextRequest) {
  const denied = await guard(req); if (denied) return denied
  const body = await req.json().catch(() => null)
  const list = await getReviews()
  const at = list.findIndex(r => r.id === body?.id)
  if (at < 0) return bad('No encontré esa opinión.', 404)
  const next = sanitizeReview({ ...list[at], ...Object.fromEntries(Object.entries(body ?? {}).filter(([k]) => ['status', 'name', 'city', 'text', 'figure', 'rating', 'photos'].includes(k))) })
  if (!next) return bad('El nombre y el comentario no pueden quedar vacíos.')
  list[at] = { ...next, id: list[at].id, source: list[at].source, createdAt: list[at].createdAt }
  await saveReviews(list)
  return NextResponse.json({ review: list[at] })
}

export async function DELETE(req: NextRequest) {
  const denied = await guard(req); if (denied) return denied
  const id = req.nextUrl.searchParams.get('id')
  const list = await getReviews()
  const target = list.find(r => r.id === id)
  if (!target) return bad('No encontré esa opinión.', 404)
  await saveReviews(list.filter(r => r.id !== id))
  await removeReviewPhotos(target.photos)
  return NextResponse.json({ ok: true })
}
