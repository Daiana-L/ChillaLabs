import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'
import { Review, REVIEW_LIMITS as L, clean, cleanText, newReviewId, toPublic } from '@/lib/reviews'
import { getApprovedReviews, getReviews, saveReviews, uploadReviewPhoto } from '@/lib/reviewsServer'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Las reseñas ya aprobadas, para mostrar en la portada. */
export async function GET() {
  const list = (await getApprovedReviews()).map(toPublic)
  return NextResponse.json({ reviews: list }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } })
}

// Tope de envíos por persona (en memoria: alcanza para frenar el abuso sin sumar infraestructura).
const hits = new Map<string, number[]>()
const WINDOW = 60 * 60 * 1000, MAX_PER_WINDOW = 4
function tooMany(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter(t => now - t < WINDOW)
  if (recent.length >= MAX_PER_WINDOW) { hits.set(ip, recent); return true }
  hits.set(ip, [...recent, now])
  if (hits.size > 2000) for (const [k, v] of hits) if (!v.some(t => now - t < WINDOW)) hits.delete(k)
  return false
}

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status })

export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'sin-ip'
  let form: FormData
  try { form = await req.formData() } catch { return fail('No se pudo leer el formulario.') }

  // Campo escondido que solo completan los robots: se responde "ok" sin guardar nada.
  if (clean(form.get('website'), 100)) return NextResponse.json({ ok: true })

  if (tooMany(ip)) return fail('Ya enviaste varias opiniones hace poco. Probá de nuevo más tarde.', 429)

  const name = clean(form.get('name'), L.nameMax)
  const text = cleanText(form.get('text'), L.textMax)
  const rating = Math.round(Number(form.get('rating')))
  if (name.length < L.nameMin) return fail('Escribí tu nombre.')
  if (text.length < L.textMin) return fail(`Contanos un poquito más (mínimo ${L.textMin} letras).`)
  if (!(rating >= 1 && rating <= 5)) return fail('Elegí cuántas estrellas le das.')
  if (form.get('consent') !== 'on') return fail('Tenés que aceptar que publiquemos tu opinión.')

  const files = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length > L.maxPhotos) return fail(`Podés subir hasta ${L.maxPhotos} fotos.`)
  if (files.reduce((a, f) => a + f.size, 0) > L.maxTotalBytes) return fail('Las fotos pesan demasiado. Probá con menos o más chicas.', 413)
  if (files.some(f => f.size > L.maxPhotoBytes)) return fail('Una de las fotos pesa demasiado.', 413)

  const existing = await getReviews()
  if (existing.filter(r => r.status === 'pending').length >= 40) return fail('Hay muchas opiniones esperando revisión. Probá en unos días.', 429)

  // Cada foto se vuelve a generar: se verifica que sea una imagen de verdad, se endereza y se le borran los datos
  // escondidos (como la ubicación del celular).
  const photos: string[] = []
  try {
    for (const f of files) {
      const out = await sharp(Buffer.from(await f.arrayBuffer()), { limitInputPixels: 40_000_000 })
        .rotate().resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
      photos.push(await uploadReviewPhoto(out))
    }
  } catch {
    return fail('No pudimos leer una de las fotos. Usá JPG, PNG o WEBP.')
  }

  const review: Review = {
    id: newReviewId(), name, text, rating, photos, status: 'pending', source: 'link', createdAt: new Date().toISOString(),
    city: clean(form.get('city'), L.cityMax) || undefined,
    figure: clean(form.get('figure'), L.figureMax) || undefined,
  }
  try { await saveReviews([review, ...existing]) } catch { return fail('No se pudo guardar tu opinión. Probá de nuevo en un rato.', 500) }
  return NextResponse.json({ ok: true })
}
