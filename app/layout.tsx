import type { Metadata } from "next";
import "./globals.css";
import "./site.css";
import "./theme.css";
import "./theme-product.css";
import "./theme-info.css";
import "./theme-admin.css";
import "./theme-mobile.css";
import "./theme-desktop.css";
import "./theme-fx.css";
import "./theme-reviews.css";
import "./theme-visor.css";
import { StoreProvider } from '@/lib/StoreContext'
import { SiteProvider } from '@/lib/SiteContext'
import { getSiteContent } from '@/lib/siteServer'
import { getPublicCatalog } from '@/lib/publicProducts'
import { SITE_URL, SITE_NAME, INSTAGRAM_URL } from '@/lib/siteUrl'
import PublicShell from '@/components/PublicShell'
import Analytics from '@/components/Analytics'

// El contenido del sitio se edita desde el panel, así que se lee en cada request.
export const dynamic = 'force-dynamic'

const DESCRIPTION = 'Figuras de anime y videojuegos en resina, pintadas a mano y hechas a pedido en Argentina. También figuras personalizadas. Pedilas por WhatsApp.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'ChillaLabs | Figuras de anime y videojuegos en resina, hechas a mano en Argentina', template: '%s | ChillaLabs' },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ['figuras de anime', 'figuras de videojuegos', 'figuras en resina', 'figuras personalizadas', 'figuras pintadas a mano', 'figuras de colección', 'Argentina'],
  alternates: { canonical: '/' },   // las demás páginas definen el suyo
  openGraph: {
    type: 'website', locale: 'es_AR', siteName: SITE_NAME,
    title: 'ChillaLabs | Figuras de anime y videojuegos en resina, hechas a mano',
    description: DESCRIPTION,
    images: [{ url: '/og-default.png', width: 1200, height: 630, alt: 'ChillaLabs – figuras en resina hechas a mano' }],
  },
  twitter: { card: 'summary_large_image', title: 'ChillaLabs | Figuras en resina hechas a mano', description: DESCRIPTION, images: ['/og-default.png'] },
  robots: { index: true, follow: true },
}

// Datos estructurados de la tienda (Google los usa para entender qué es el sitio y dónde vende).
const ORG_JSON_LD = {
  '@context': 'https://schema.org', '@type': 'Store', '@id': `${SITE_URL}/#store`,
  name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon.png`, image: `${SITE_URL}/og-default.png`,
  description: DESCRIPTION, areaServed: { '@type': 'Country', name: 'Argentina' }, priceRange: '$$',
  sameAs: [INSTAGRAM_URL], currenciesAccepted: 'ARS', knowsLanguage: 'es-AR',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [content, catalog] = await Promise.all([getSiteContent(), getPublicCatalog()])
  return (
    <html lang="es-AR">
      <head>
        {/* La fuente principal se pide de entrada, sin esperar a que se lea el CSS. */}
        <link rel="preload" href="/fonts/nunito-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSON_LD) }} />
        <Analytics />
        <SiteProvider content={content}>
          <StoreProvider initial={catalog}>
            <PublicShell>{children}</PublicShell>
          </StoreProvider>
        </SiteProvider>
      </body>
    </html>
  )
}
