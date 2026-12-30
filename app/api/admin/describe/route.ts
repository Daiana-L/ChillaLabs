import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { verifyAdminCookie } from '@/lib/adminAuth'

// Genera la descripción de una figura con IA (solo desde el panel, con sesión de admin).
// Necesita la variable ANTHROPIC_API_KEY (local: .env.local · producción: Vercel).
export const maxDuration = 60

const SYSTEM = `Escribís descripciones de productos para ChillaLabs, una tienda argentina de figuras coleccionables de anime y videojuegos hechas en resina, pintadas a mano (pincel y aerógrafo) y fabricadas a pedido. Se envían a todo el país en caja protectora ChillaBox.

Escribí en español rioplatense (voseo natural), cálido y claro, sin exagerar.

Reglas:
- Entre 60 y 110 palabras, en un solo párrafo, sin títulos, listas, emojis ni comillas.
- Nombrá el personaje y la serie de forma natural, una o dos veces, porque la gente los busca en Google.
- Mencioná que es una figura en resina, pintada a mano y hecha a pedido en Argentina.
- Cerrá con una frase breve que invite a pedir una figura personalizada de otro personaje o idea por WhatsApp (por ejemplo: «¿Querés otro personaje? También hacemos figuras personalizadas.»), sin repetirla textual en todas.
- Sobre el personaje, decí solo lo que sepas con seguridad (quién es, de qué serie, qué lo caracteriza). Si no lo reconocés o no estás seguro, no inventes: escribí una descripción más general centrada en la figura y la pose o detalles que te dieron.
- Usá solo los datos que te pasan (tamaño, notas). No inventes medidas, materiales, accesorios, precios, plazos ni stock.
- Devolvé únicamente el texto de la descripción.`

type Body = { name?: string; series?: string; category?: string; size?: string; notes?: string }

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: NextRequest) {
  const session = req.cookies.get('chilla_admin_session')
  if (!session?.value || !await verifyAdminCookie(session.value, process.env.ADMIN_PASSWORD || 'chilla2025')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'Falta configurar la clave de IA (ANTHROPIC_API_KEY).' }, { status: 503 })
  }

  let body: Body
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 }) }
  const name = clean(body.name, 120)
  const series = clean(body.series, 120)
  if (!name) return NextResponse.json({ error: 'Poné primero el nombre del personaje.' }, { status: 400 })

  const datos = [
    `Personaje / nombre de la figura: ${name}`,
    series && `Serie o juego: ${series}`,
    clean(body.category, 40) && `Categoría: ${clean(body.category, 40)}`,
    clean(body.size, 60) && `Tamaño: ${clean(body.size, 60)}`,
    clean(body.notes, 600) && `Notas de la dueña sobre esta figura: ${clean(body.notes, 600)}`,
  ].filter(Boolean).join('\n')

  try {
    const client = new Anthropic()
    const res = await client.beta.messages.create({
      model: 'claude-opus-5-6',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Escribí la descripción de esta figura:\n\n${datos}` }],
    })
    if (res.stop_reason === 'refusal') {
      return NextResponse.json({ error: 'La IA no pudo generar este texto. Escribilo a mano o probá con otras palabras.' }, { status: 422 })
    }
    const text = res.content.flatMap(b => (b.type === 'text' ? [b.text] : [])).join('').trim()
    if (!text) return NextResponse.json({ error: 'La IA no devolvió texto. Probá de nuevo.' }, { status: 502 })
    return NextResponse.json({ description: text })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ error: 'Demasiados pedidos seguidos. Esperá un minuto y probá de nuevo.' }, { status: 429 })
    if (e instanceof Anthropic.AuthenticationError) return NextResponse.json({ error: 'La clave de IA no es válida. Revisá ANTHROPIC_API_KEY.' }, { status: 502 })
    if (e instanceof Anthropic.APIError) return NextResponse.json({ error: `Error del servicio de IA (${e.status}).` }, { status: 502 })
    return NextResponse.json({ error: 'No se pudo generar la descripción.' }, { status: 500 })
  }
}
