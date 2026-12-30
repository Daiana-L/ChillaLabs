import { SITE_URL, SITE_NAME, INSTAGRAM_URL } from '@/lib/siteUrl'
import { getPublicCatalog } from '@/lib/publicProducts'
import { googleSnippet } from '@/lib/productDesc'

export const dynamic = 'force-dynamic'

// Resumen del sitio para asistentes de IA (formato llms.txt). Se arma solo con las figuras publicadas.
export async function GET() {
  const catalog = await getPublicCatalog()
  const figuras = (catalog?.products ?? []).map(p => {
    const quien = [p.name, p.series].filter(Boolean).join(' · ')
    const estado = p.type === 'stock' && (p.stock ?? 0) > 0 ? 'en stock' : 'a pedido'
    const resumen = googleSnippet(p.description, 140)
    return `- [${quien}](${SITE_URL}/producto/${p.id}): figura en resina, ${estado}.${resumen ? ` ${resumen}` : ''}`
  })

  const texto = `# ${SITE_NAME}

> Tienda argentina de figuras coleccionables de anime y videojuegos en resina, pintadas a mano (pincel y aerógrafo) y hechas a pedido. Envíos a todo Argentina. También hacemos figuras personalizadas de cualquier personaje o idea.

## Cómo comprar
- Se elige una figura del catálogo, o se pide una personalizada, y se encarga por WhatsApp.
- Cada figura se fabrica a pedido. Para empezar se paga una seña del 50%. Algunas figuras también se pueden pagar completas en 3 cuotas con tarjeta de crédito.
- Plazo estimado de fabricación: de 3 a 4 semanas (puede variar según la figura; se confirma al pedir).
- Se envía a todo el país en una caja protectora propia (ChillaBox).
- Los precios están en pesos argentinos y se actualizan según el dólar, por eso se confirman al pedir.

## Páginas principales
- [Catálogo de figuras](${SITE_URL}/catalogo): todas las figuras disponibles, con filtros por anime, videojuegos, stock y cuotas.
- [Figura personalizada](${SITE_URL}/personalizada): formulario para pedir un personaje que no está en el catálogo (se envía por WhatsApp).
- [Cómo pedir](${SITE_URL}/como-pedir): paso a paso para encargar una figura.
- [Sobre mí](${SITE_URL}/sobre-mi): quién hace las figuras y cómo es el proceso.
- [Contacto](${SITE_URL}/contacto): WhatsApp e Instagram.
- [Instagram](${INSTAGRAM_URL}): fotos de figuras terminadas.

## Figuras publicadas
${figuras.length ? figuras.join('\n') : `- Mirá el catálogo completo en ${SITE_URL}/catalogo`}
`
  return new Response(texto, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' },
  })
}
