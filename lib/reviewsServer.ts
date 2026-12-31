import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { readJson, writeJson } from '@/lib/siteServer'
import { Review, REVIEW_LIMITS as L, clean, cleanText } from '@/lib/reviews'

const FOLDER = 'reviews'
export const PHOTO_BUCKET = 'products'
export const PHOTO_PREFIX = 'reviews/'

const STATUSES = ['pending', 'approved', 'hidden']

/** Normaliza lo que viene del almacenamiento (o de un guardado) para que nunca rompa la web. */
export function sanitizeReview(r: Partial<Review> | null | undefined): Review | null {
  if (!r || typeof r !== 'object') return null
  const name = clean(r.name, L.nameMax)
  const text = cleanText(r.text, L.textMax)
  if (!name || !text) return null
  const rating = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)))
  const photos = (Array.isArray(r.photos) ? r.photos : []).filter((u): u is string => typeof u === 'string' && /^https?:\/\//.test(u)).slice(0, L.maxPhotos)
  return {
    id: clean(r.id, 40) || `${Date.now()}`,
    name, text, rating, photos,
    city: clean(r.city, L.cityMax) || undefined,
    figure: clean(r.figure, L.figureMax) || undefined,
    status: STATUSES.includes(r.status as string) ? (r.status as Review['status']) : 'pending',
    createdAt: typeof r.createdAt === 'string' && !Number.isNaN(Date.parse(r.createdAt)) ? r.createdAt : new Date().toISOString(),
    source: r.source === 'manual' ? 'manual' : 'link',
  }
}

export async function getReviews(): Promise<Review[]> {
  const stored = await readJson<Review[]>(FOLDER)
  return (Array.isArray(stored) ? stored : []).map(sanitizeReview).filter((r): r is Review => !!r)
}

export async function saveReviews(list: Review[]) {
  await writeJson(FOLDER, list, 10)
}

/** Las que ya se pueden mostrar, de la más nueva a la más vieja. */
export async function getApprovedReviews(): Promise<Review[]> {
  return (await getReviews()).filter(r => r.status === 'approved').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Sube una foto ya achicada y devuelve su URL pública. */
export async function uploadReviewPhoto(bytes: Buffer): Promise<string> {
  const path = `${PHOTO_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 10)}.webp`
  const { error } = await supabaseAdmin.storage.from(PHOTO_BUCKET)
    .upload(path, bytes, { contentType: 'image/webp', cacheControl: '31536000' })
  if (error) throw new Error(error.message)
  return supabaseAdmin.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
}

/** Borra del almacenamiento las fotos de una reseña eliminada (solo las que subió el formulario). */
export async function removeReviewPhotos(urls: string[]) {
  const marker = `/${PHOTO_BUCKET}/`
  const paths = urls.map(u => { const i = u.indexOf(marker); return i < 0 ? '' : decodeURIComponent(u.slice(i + marker.length).split('?')[0]) })
    .filter(p => p.startsWith(PHOTO_PREFIX))
  if (paths.length) await supabaseAdmin.storage.from(PHOTO_BUCKET).remove(paths).catch(() => {})
}
