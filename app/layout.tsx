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
import { StoreProvider } from '@/lib/StoreContext'
import { SiteProvider } from '@/lib/SiteContext'
import { getSiteContent } from '@/lib/siteServer'
import PublicShell from '@/components/PublicShell'
import Analytics from '@/components/Analytics'

// El contenido del sitio se edita desde el panel, así que se lee en cada request.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'ChillaLabs – Figuras en resina a pedido',
  description: 'Figuras de anime y videojuegos en resina, pintadas a mano y con aerógrafo. Hechas a pedido en Argentina.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const content = await getSiteContent()
  return (
    <html lang="es">
      <body>
        <Analytics />
        <SiteProvider content={content}>
          <StoreProvider>
            <PublicShell>{children}</PublicShell>
          </StoreProvider>
        </SiteProvider>
      </body>
    </html>
  )
}
