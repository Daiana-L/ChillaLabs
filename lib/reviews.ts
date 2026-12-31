// Reseñas de clientes: tipos y reglas compartidas entre el formulario público, el panel y la portada.

export type ReviewStatus = 'pending' | 'approved' | 'hidden'

export interface Review {
  id: string
  name: string            // solo nombre (o nombre e inicial), se muestra tal cual
  city?: string
  rating: number          // 1 a 5
  text: string
  figure?: string         // figura que encargó (opcional)
  photos: string[]        // URLs públicas
  status: ReviewStatus
  createdAt: string       // ISO
  source: 'link' | 'manual'
}

/** Lo único que se muestra en la web: nada de estado ni de datos internos. */
export type PublicReview = Pick<Review, 'id' | 'name' | 'city' | 'rating' | 'text' | 'figure' | 'photos' | 'createdAt'>

export const REVIEW_LIMITS = {
  nameMin: 2, nameMax: 40,
  cityMax: 40,
  figureMax: 80,
  textMin: 10, textMax: 600,
  maxPhotos: 3,
  maxPhotoBytes: 1_500_000,       // cada foto llega ya achicada desde el navegador
  maxTotalBytes: 4_000_000,       // Vercel corta los pedidos de más de 4,5 MB
}

export const toPublic = (r: Review): PublicReview =>
  ({ id: r.id, name: r.name, city: r.city, rating: r.rating, text: r.text, figure: r.figure, photos: r.photos, createdAt: r.createdAt })

/** Quita espacios de más y recorta. */
export const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''

/** Igual que `clean` pero conserva los saltos de línea del comentario. */
export const cleanText = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : ''

export const newReviewId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

/** Mensaje listo para mandarle a un cliente por WhatsApp. */
export function reviewInvite(url: string, figure?: string) {
  const f = figure?.trim()
  return `¡Hola! Gracias por tu pedido${f ? ` de ${f}` : ''} 💜 Si te gustó, me ayudás muchísimo dejando tu opinión (y una foto de la figura en tu casa si querés). Son 2 minutos: ${url}`
}
