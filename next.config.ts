import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite abrir el servidor de desarrollo desde el celular en la misma red Wi-Fi.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
  async headers() {
    // El panel nunca debe aparecer en Google.
    return [{ source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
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
