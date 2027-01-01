import type { NextConfig } from "next";

// Fotos de las figuras (Storage de Supabase) que se sirven redimensionadas.
const supabaseHost = (() => { try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').hostname } catch { return '' } })()

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseHost ? [{ protocol: 'https', hostname: supabaseHost, pathname: '/storage/v1/object/public/**' }] : [],
    formats: ['image/webp'],
    minimumCacheTTL: 2678400, // las fotos tienen nombre único: si se cambia una, es otra URL
  },
  // Permite abrir el servidor de desarrollo desde el celular en la misma red Wi-Fi.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
  async headers() {
    // El panel nunca debe aparecer en Google.
    const imagenes = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }]
    return [
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      // Fuentes: no cambian nunca. Imágenes del sitio: un día en el navegador y se renuevan solas en segundo plano.
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/brand/:path*', headers: imagenes },
      { source: '/trabajos/:path*', headers: imagenes },
      { source: '/sobre-mi/:path*', headers: imagenes },
    ]
  },
  // URL corta del visor 360 de un cliente: /visor/patchouli
  async rewrites() {
    return [{ source: '/visor/patchouli', destination: '/visor/patchouli.html' }]
  },
  async redirects() {
    return [
      { source: '/stock', destination: '/catalogo', permanent: true },
      { source: '/preventas', destination: '/catalogo', permanent: true },
      { source: '/carrito', destination: '/catalogo', permanent: true },
      { source: '/checkout', destination: '/catalogo', permanent: true },
      { source: '/confirmacion', destination: '/catalogo', permanent: true },
      { source: '/cuenta', destination: '/catalogo', permanent: true },
      { source: '/login', destination: '/catalogo', permanent: true },
      { source: '/registro', destination: '/catalogo', permanent: true },
    ]
  },
}

export default nextConfig;
