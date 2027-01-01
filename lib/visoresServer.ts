import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { readJson, writeJson } from '@/lib/siteServer'
import { Visor, sanitizeVisor } from '@/lib/visores'

const FOLDER = 'visores'
export const VISOR_BUCKET = 'products'
export const visorPrefix = (id: string) => `visor/${id}/`

export async function getVisores(): Promise<Visor[]> {
  const stored = await readJson<Visor[]>(FOLDER)
  return (Array.isArray(stored) ? stored : []).map(sanitizeVisor).filter((v): v is Visor => !!v)
}
export async function saveVisores(list: Visor[]) { await writeJson(FOLDER, list, 10) }
export async function getVisor(id: string): Promise<Visor | null> { return (await getVisores()).find(v => v.id === id) ?? null }

export const visorBaseUrl = (id: string) =>
  supabaseAdmin.storage.from(VISOR_BUCKET).getPublicUrl(`${visorPrefix(id)}x`).data.publicUrl.replace(/x$/, '')

export async function uploadFrame(id: string, name: string, bytes: ArrayBuffer) {
  const { error } = await supabaseAdmin.storage.from(VISOR_BUCKET)
    .upload(`${visorPrefix(id)}${name}`, bytes, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: true })
  if (error) throw new Error(error.message)
}

export async function removeFrames(id: string) {
  const bucket = supabaseAdmin.storage.from(VISOR_BUCKET)
  const { data } = await bucket.list(visorPrefix(id).replace(/\/$/, ''), { limit: 500 })
  const paths = (data ?? []).map(f => `${visorPrefix(id)}${f.name}`)
  if (paths.length) await bucket.remove(paths).catch(() => {})
}
