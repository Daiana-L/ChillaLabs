import type { CSSProperties } from 'react'

// Encuadre de la portada. Se guarda pegado a la URL de la foto como "#f=x,y,zoom" (el navegador ignora el
// fragmento al cargar la imagen), así no hace falta cambiar la base de datos.
//   x, y: punto de la foto (0–100 %) que queda fijo en el marco; zoom: 1 = sin acercar.
export interface CoverFrame { x: number; y: number; z: number }
export const DEFAULT_FRAME: CoverFrame = { x: 50, y: 0, z: 1 } // = como se veían antes (arriba y centrada)
export const FRAME_MAX_ZOOM = 3

const RE = /#f=(-?[\d.]+),(-?[\d.]+),([\d.]+)$/
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

export function splitFrame(url: string): { src: string; frame?: CoverFrame } {
  const m = RE.exec(url)
  if (!m) return { src: url }
  return { src: url.slice(0, m.index), frame: { x: clamp(+m[1], 0, 100), y: clamp(+m[2], 0, 100), z: clamp(+m[3], 1, FRAME_MAX_ZOOM) } }
}

export const isDefaultFrame = (f: CoverFrame) =>
  Math.abs(f.x - DEFAULT_FRAME.x) < 0.5 && Math.abs(f.y - DEFAULT_FRAME.y) < 0.5 && Math.abs(f.z - DEFAULT_FRAME.z) < 0.01

export function withFrame(url: string, frame?: CoverFrame | null): string {
  const { src } = splitFrame(url)
  if (!frame || isDefaultFrame(frame)) return src
  const r = (n: number, d: number) => String(Math.round(n * 10 ** d) / 10 ** d)
  return `${src}#f=${r(frame.x, 1)},${r(frame.y, 1)},${r(frame.z, 2)}`
}

// Estilo de la <img> (object-fit: cover): enfoca el punto elegido y acerca desde ese mismo punto.
export function frameStyle(frame?: CoverFrame | null): CSSProperties | undefined {
  if (!frame) return undefined
  return {
    objectPosition: `${frame.x}% ${frame.y}%`,
    transformOrigin: `${frame.x}% ${frame.y}%`,
    ['--cz' as string]: frame.z,
  } as CSSProperties
}
