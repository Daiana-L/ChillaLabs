'use client'
import { useCallback, type CSSProperties } from 'react'
import { isOptimizable, optimizedAttrs } from '@/lib/imgOpt'

/** Foto de una figura. Si se puede, se pide ya redimensionada; si el optimizador falla, vuelve sola a la foto original. */
export default function ProductImg({ src, alt = '', style, className, widths = [384, 640, 828], sizes = '(max-width: 760px) 50vw, 300px', priority = false }: {
  src: string; alt?: string; style?: CSSProperties; className?: string; widths?: number[]; sizes?: string; priority?: boolean
}) {
  const opt = isOptimizable(src)
  const toOriginal = useCallback((img: HTMLImageElement) => {
    if (img.dataset.fb) return
    img.dataset.fb = '1'; img.removeAttribute('srcset'); img.removeAttribute('sizes'); img.src = src
  }, [src])
  // Si el error ocurrió antes de que cargara el JavaScript, se detecta al engancharse.
  const ref = useCallback((img: HTMLImageElement | null) => { if (img && opt && img.complete && img.naturalWidth === 0) toOriginal(img) }, [opt, toOriginal])
  const attrs = opt ? optimizedAttrs(src, widths, sizes) : { src }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} {...attrs} alt={alt} className={className} style={style} decoding="async"
      loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined}
      onError={e => { if (opt) toOriginal(e.currentTarget) }} />
  )
}
