// Optimiza una foto en el navegador antes de subirla (menos almacenamiento y subida más rápida).
// Respeta la orientación del celular, achica a 1800 px de lado largo máximo y la pasa a WebP (calidad 86).
// Si el resultado no es más liviano que el original, se sube el original. Los GIF no se tocan (pueden ser animados).
export const MAX_RAW_BYTES = 25 * 1024 * 1024 // lo que aceptamos elegir; lo que se sube ya viene optimizado
const MAX_SIDE = 1800
const QUALITY = 0.86

export async function compressImage(file: File): Promise<File> {
  if (file.type === 'image/gif' || !file.type.startsWith('image/')) return file
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const blob: Blob | null = await new Promise(res => canvas.toBlob(res, 'image/webp', QUALITY))
    if (!blob || blob.type !== 'image/webp') return file // el navegador no sabe WebP
    if (blob.size >= file.size && scale === 1) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
  } catch {
    return file
  }
}
