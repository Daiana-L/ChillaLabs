// Varias fotos por figura sin tocar el esquema: la columna "image" guarda una sola URL (como siempre)
// o, si hay más de una, un arreglo JSON de URLs. La primera es la foto principal.
export const MAX_IMAGES = 8

export function decodeImages(raw?: string | null): string[] {
  if (!raw) return []
  const t = raw.trim()
  if (t.startsWith('[')) {
    try { const a = JSON.parse(t); if (Array.isArray(a)) return a.filter((x): x is string => typeof x === 'string' && !!x) } catch { /* era una URL rara, se usa tal cual */ }
  }
  return [t]
}

export function encodeImages(list?: string[] | null): string | null {
  const l = (list ?? []).filter(Boolean).slice(0, MAX_IMAGES)
  return l.length === 0 ? null : l.length === 1 ? l[0] : JSON.stringify(l)
}
