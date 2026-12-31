import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { DEFAULT_CONTENT, DEFAULT_DISCOUNTS, Discount, SiteContent } from '@/lib/site'

// El contenido editable se guarda como JSON en un bucket privado de Supabase Storage.
const BUCKET = 'site-config'
let bucketReady = false

async function ensureBucket() {
  if (bucketReady) return
  const { data } = await supabaseAdmin.storage.getBucket(BUCKET)
  if (!data) await supabaseAdmin.storage.createBucket(BUCKET, { public: false })
  bucketReady = true
}

// Cada guardado crea un archivo nuevo (<carpeta>/<timestamp>.json) y se lee siempre el más reciente.
// Así se evita que el CDN de Storage devuelva una versión vieja de un archivo sobrescrito.
export async function readJson<T>(folder: string): Promise<T | null> {
  try {
    await ensureBucket()
    const { data: files } = await supabaseAdmin.storage.from(BUCKET)
      .list(folder, { limit: 1, sortBy: { column: 'name', order: 'desc' } })
    const latest = files?.[0]
    if (!latest) return null
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(`${folder}/${latest.name}`)
    if (error || !data) return null
    return JSON.parse(await data.text()) as T
  } catch {
    return null
  }
}

export async function writeJson(folder: string, value: unknown, keep = 5) {
  await ensureBucket()
  const bucket = supabaseAdmin.storage.from(BUCKET)
  const { error } = await bucket.upload(`${folder}/${Date.now()}.json`,
    new Blob([JSON.stringify(value)], { type: 'application/json' }), { contentType: 'application/json' })
  if (error) throw new Error(error.message)
  // conservar solo las últimas `keep` versiones
  const { data: files } = await bucket.list(folder, { limit: 200, sortBy: { column: 'name', order: 'desc' } })
  const old = (files ?? []).slice(keep).map(f => `${folder}/${f.name}`)
  if (old.length) await bucket.remove(old)
}

/** Migración de una sola vez: un home guardado antes de existir las cuotas no tiene la sección;
 *  se la suma tras "Figuras más populares". Cuando se guarda desde el panel queda `settings.cuotas`
 *  y a partir de ahí se respeta lo que el panel tenga (si la borrás, no vuelve). */
function withCuotasSection(stored: Partial<SiteContent> | null): SiteContent['home'] {
  const home = stored?.home ?? DEFAULT_CONTENT.home
  if (!stored?.home || stored.settings?.cuotas) return home
  if (home.some(s => s.type === 'products' && s.variant === 'cuotas')) return home
  const def = DEFAULT_CONTENT.home.find(s => s.id === 'cuotas')
  if (!def) return home
  const at = home.findIndex(s => s.id === 'productos')
  const i = at >= 0 ? at + 1 : Math.min(1, home.length)
  return [...home.slice(0, i), def, ...home.slice(i)]
}

let contentCache: { at: number; value: SiteContent } | null = null
const TTL = 3_000

/** Una portada guardada antes de existir las reseñas no tiene la sección: se suma justo antes del llamado final.
 *  No se ve nada hasta que haya una opinión aprobada. Al guardar desde el panel queda la marca y se respeta lo que haya. */
function withReviewsSection(stored: Partial<SiteContent> | null, home: SiteContent['home']): SiteContent['home'] {
  if (!stored?.home || stored.settings?.reviewsSection) return home
  if (home.some(s => s.type === 'reviews')) return home
  const def = DEFAULT_CONTENT.home.find(s => s.type === 'reviews')
  if (!def) return home
  const at = home.findIndex(s => s.type === 'cta')
  const i = at >= 0 ? at : home.length
  return [...home.slice(0, i), def, ...home.slice(i)]
}

export async function getSiteContent(fresh = false): Promise<SiteContent> {
  if (!fresh && contentCache && Date.now() - contentCache.at < TTL) return contentCache.value
  const stored = await readJson<Partial<SiteContent>>('content')
  const value: SiteContent = {
    settings: { ...DEFAULT_CONTENT.settings, ...(stored?.settings ?? {}),
      announcement: { ...DEFAULT_CONTENT.settings.announcement, ...(stored?.settings?.announcement ?? {}) },
      cuotas: { ...DEFAULT_CONTENT.settings.cuotas, ...(stored?.settings?.cuotas ?? {}) } },
    home: withReviewsSection(stored, withCuotasSection(stored)),
  }
  contentCache = { at: Date.now(), value }
  return value
}

export async function saveSiteContent(content: SiteContent) {
  await writeJson('content', content)
  contentCache = { at: Date.now(), value: content }
}

export async function getDiscounts(): Promise<Discount[]> {
  return (await readJson<Discount[]>('discounts')) ?? DEFAULT_DISCOUNTS
}

export async function saveDiscounts(list: Discount[]) {
  await writeJson('discounts', list)
}
