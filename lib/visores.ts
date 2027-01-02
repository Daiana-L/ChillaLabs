/** Visores 360° para que un cliente vea cómo quedó su figura. Solo guardamos imágenes, nunca el STL. */
export type Visor = {
  id: string            // es el enlace: /visor/<id>
  name: string
  rows: number          // alturas de cámara
  cols: number          // giros por vuelta
  w: number
  h: number
  bg: string            // color de fondo (#rrggbb)
  createdAt: string
}

export const VISOR = { rows: 3, cols: 60, w: 1080, h: 1350, hiScale: 2, bg: '#e5e2eb', elevations: [0, 20, 40] }

export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'figura'
/** Enlace imposible de adivinar: nombre + 6 letras al azar. */
export const newVisorId = (name: string) => `${slugify(name)}-${Math.random().toString(36).slice(2, 8)}`
export const isVisorId = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9-]{3,48}$/.test(s)
/** hi = la foto grande (2× más píxeles) que solo se descarga al acercar. */
export const frameName = (row: number, col: number, hi = false) => `${hi ? 'h' : 'e'}${row}_a${col}.jpg`
export const isFrameName = (s: unknown): s is string => typeof s === 'string' && /^[eh][0-2]_a\d{1,3}\.jpg$/.test(s)

export function sanitizeVisor(v: Partial<Visor> | null | undefined): Visor | null {
  if (!v || typeof v !== 'object' || !isVisorId(v.id)) return null
  const name = typeof v.name === 'string' ? v.name.trim().slice(0, 60) : ''
  if (!name) return null
  return {
    id: v.id, name,
    rows: VISOR.rows, cols: VISOR.cols, w: VISOR.w, h: VISOR.h,
    bg: typeof v.bg === 'string' && /^#[0-9a-f]{6}$/i.test(v.bg) ? v.bg : VISOR.bg,
    createdAt: typeof v.createdAt === 'string' && !Number.isNaN(Date.parse(v.createdAt)) ? v.createdAt : new Date().toISOString(),
  }
}
