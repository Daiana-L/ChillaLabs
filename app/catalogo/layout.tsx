import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Catálogo de figuras en resina: anime y videojuegos',
  description: 'Figuras de anime y videojuegos en resina, pintadas a mano y a pedido en Argentina. ¿No está tu personaje? Pedí tu figura personalizada.',
  alternates: { canonical: '/catalogo' },
  openGraph: { type: 'website', locale: 'es_AR', siteName: 'ChillaLabs', title: 'Catálogo de figuras en resina | ChillaLabs', description: 'Figuras de anime y videojuegos en resina, pintadas a mano, hechas a pedido en Argentina.', url: '/catalogo', images: [{ url: '/og-default.png', width: 1200, height: 630 }] },
}

export default function CatalogoLayout({ children }: { children: React.ReactNode }) { return children }
