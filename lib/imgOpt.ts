// Fotos de las figuras: se piden redimensionadas al optimizador de imágenes de Next (más livianas y con caché en el CDN).
// Solo las que están en nuestro Storage de Supabase; cualquier otra imagen se usa tal cual.
const HOST = (() => { try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').hostname } catch { return '' } })()

export const isOptimizable = (u?: string): u is string => !!u && !!HOST && u.startsWith(`https://${HOST}/storage/v1/object/public/`)
const optUrl = (u: string, w: number) => `/_next/image?url=${encodeURIComponent(u)}&w=${w}&q=75`

/** src + srcSet para un ancho de pantalla variable; `widths` deben ser anchos permitidos por Next (384, 640, 750, 828, 1080, 1200…). */
export function optimizedAttrs(u: string, widths: number[], sizes: string) {
  return {
    src: optUrl(u, widths[Math.floor(widths.length / 2)]),
    srcSet: widths.map(w => `${optUrl(u, w)} ${w}w`).join(', '),
    sizes,
  }
}
