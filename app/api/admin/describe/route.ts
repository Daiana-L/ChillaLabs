import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { verifyAdminCookie } from '@/lib/adminAuth'

// Genera la descripción de una figura con IA (solo desde el panel, con sesión de admin).
// Necesita la variable ANTHROPIC_API_KEY (local: .env.local · producción: Vercel).
export const maxDuration = 60

// Sonnet: buen equilibrio entre calidad y costo (menos de 1 centavo de dólar por descripción).
// Se puede cambiar con ANTHROPIC_MODEL (ej: claude-haiku-5-5 para gastar menos, claude-opus-5-6 para más calidad).
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-6'

const SYSTEM = `Escribís descripciones de productos para ChillaLabs, una tienda argentina de figuras coleccionables de anime y videojuegos hechas en resina, pintadas a mano (pincel y aerógrafo) y fabricadas a pedido. Se envían a todo el país en caja protectora ChillaBox.

Escribí en español rioplatense (voseo natural), cálido y claro, sin exagerar. Devolvé EXACTAMENTE dos párrafos separados por una línea en blanco, sin títulos, listas, emojis ni comillas:

PÁRRAFO 1 — texto para Google (máximo 150 caracteres contando espacios, una o dos frases):
- Tiene que entenderse solo, como resultado de búsqueda.
- Incluí el nombre del personaje, la serie o juego, y "figura en resina pintada a mano" o similar.
- Si el nombre de la serie ya contiene el del personaje (por ejemplo "Frieren: Más allá del final del viaje"), no repitas el nombre: escribí "Figura de Frieren en resina pintada a mano, de Más allá del final del viaje".
- Incluí "Argentina" o "a pedido".
- No cierres con puntos suspensivos ni lo dejes cortado.

PÁRRAFO 2 — sobre el personaje (entre 25 y 45 palabras, 2 o 3 frases cortas, nunca más):
- Contá quién es el personaje y qué lo hace especial (su papel en la serie o juego, qué lo caracteriza). Andá directo al dato, sin adornos ni frases de relleno.
- NO repitas que la figura es de resina, pintada a mano o hecha a pedido: eso ya está en el párrafo 1 y se ven juntos en la página.
- Cerrá con una frase muy breve que invite a pedir una figura personalizada de otro personaje o idea por WhatsApp, sin repetirla textual en todas.

Reglas de contenido:
- Sobre el personaje, decí solo lo que sepas con seguridad. Si no lo reconocés o no estás seguro, no inventes: escribí algo más general centrado en la figura y en los datos que te dieron.
- Evitá spoilers importantes de la historia.
- No traduzcas ni inventes nombres propios (lugares, objetos, hechizos, ataques): usá el nombre original o, si no estás seguro, no lo nombres.
- Usá solo los datos que te pasan (tamaño, notas). No inventes medidas, materiales, accesorios, precios, plazos ni stock.
- Devolvé únicamente los dos párrafos.`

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
      model: MODEL,
      max_tokens: 4000,
      // Los modelos Haiku no tienen respaldo del lado del servidor.
      ...(MODEL.includes('haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
      output_config: { effort: 'low' },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Escribí la descripción de esta figura:\n\n${datos}` }],
    })
    if (res.stop_reason === 'refusal') {
      return NextResponse.json({ error: 'La IA no pudo generar este texto. Escribilo a mano o probá con otras palabras.' }, { status: 422 })
    }
    const text = res.content.flatMap(b => (b.type === 'text' ? [b.text] : [])).join('').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim()
    if (!text) return NextResponse.json({ error: 'La IA no devolvió texto. Probá de nuevo.' }, { status: 502 })
    return NextResponse.json({ description: text })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ error: 'Demasiados pedidos seguidos. Esperá un minuto y probá de nuevo.' }, { status: 429 })
    if (e instanceof Anthropic.AuthenticationError) return NextResponse.json({ error: 'La clave de IA no es válida. Revisá ANTHROPIC_API_KEY.' }, { status: 502 })
    if (e instanceof Anthropic.APIError && /credit balance/i.test(e.message)) {
      return NextResponse.json({ error: 'Se terminó el crédito de la IA. Podés escribir la descripción a mano o sumar crédito en la consola de Anthropic.' }, { status: 402 })
    }
    if (e instanceof Anthropic.APIError) return NextResponse.json({ error: `Error del servicio de IA (${e.status}).` }, { status: 502 })
    return NextResponse.json({ error: 'No se pudo generar la descripción.' }, { status: 500 })
  }
}
