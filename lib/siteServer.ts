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

let contentCache: { at: number; value: SiteContent } | null = null
const TTL = 3_000

export async function getSiteContent(fresh = false): Promise<SiteContent> {
  if (!fresh && contentCache && Date.now() - contentCache.at < TTL) return contentCache.value
  const stored = await readJson<Partial<SiteContent>>('content')
  const value: SiteContent = {
    settings: { ...DEFAULT_CONTENT.settings, ...(stored?.settings ?? {}),
      announcement: { ...DEFAULT_CONTENT.settings.announcement, ...(stored?.settings?.announcement ?? {}) },
      cuotas: { ...DEFAULT_CONTENT.settings.cuotas, ...(stored?.settings?.cuotas ?? {}) } },
    home: stored?.home ?? DEFAULT_CONTENT.home,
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
