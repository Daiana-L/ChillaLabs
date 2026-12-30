import type { Product } from '@/types'

// Productos de ejemplo SOLO para previsualizar el diseño. Se usan cuando NEXT_PUBLIC_DEMO_PRODUCTS=true
// (definido en .env.local; no existe en producción). Precios en ARS al dólar de referencia.
const RATE = 1650
const mk = (id: number, name: string, series: string, category: string, image: string, usd: number, size: string, wait: string, images?: string[]): Product => ({
  id, name, series, category, type: 'preventa', size, bg: '#F0E6FF', image, images, stock: 0, wait,
  description: `Figura de ${name} de ${size} cm en resina, pintada a mano y con aerógrafo. Se fabrica a pedido, una por una.`,
  priceUsd: usd, price: usd * RATE,
})

export const DEMO_PRODUCTS: Product[] = [
  mk(101, 'Reze', 'Chainsaw Man', 'Anime', '/stock-1.png', 200, '25', '3 a 4 semanas', ['/stock-1.png', '/stock-2.png', '/stock-3.png', '/preventa-1.png', '/preventa-2.png']),
  mk(102, 'MaoMao', 'The Apothecary Diaries', 'Anime', '/stock-2.png', 155, '26', '3 a 4 semanas'),
  mk(103, 'Link · Hyrule', 'The Legend of Zelda', 'Videojuegos', '/stock-3.png', 250, '20', '4 a 5 semanas'),
  mk(104, 'Nezuko', 'Demon Slayer', 'Anime', '/preventa-1.png', 175, '14', '3 a 4 semanas'),
  mk(105, 'Hollow Knight', 'Team Cherry', 'Videojuegos', '/preventa-2.png', 210, '18', '4 a 5 semanas'),
  mk(106, 'Snorlax', 'Pokémon', 'Videojuegos', '/preventa-3.png', 135, '11', '2 a 3 semanas'),
]
// Dos figuras con "precio anterior" para ver el tachado en el catálogo y la ficha.
for (const [id, was] of [[101, 260], [104, 230]] as const) { const p = DEMO_PRODUCTS.find(x => x.id === id); if (p) p.originalPrice = was * RATE }
// Una figura "en stock" para ver el filtro y la etiqueta en la vista previa local.
for (const id of [106]) { const p = DEMO_PRODUCTS.find(x => x.id === id); if (p) { p.type = 'stock'; p.stock = 2 } }
// Colores de fondo de foto de ejemplo (el resto queda en "Automático").
for (const [id, bg] of [[101, '#FDEBE1'], [104, '#2A2238']] as const) { const p = DEMO_PRODUCTS.find(x => x.id === id); if (p) p.bg = bg }
// Figuras marcadas "en 3 cuotas" (en el panel real se marca al crear/editar cada figura).
for (const id of [101, 102, 104, 105]) { const p = DEMO_PRODUCTS.find(x => x.id === id); if (p) p.cuotas = true }
export const DEMO_RATE = RATE
