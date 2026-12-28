// Cotización del dólar oficial (venta) desde dolarapi.com, cacheada 1 hora.
let last: { rate: number; updatedAt: string } | null = null

export async function getDolarOficial(): Promise<{ rate: number; updatedAt: string } | null> {
  try {
    const res = await fetch('https://dolarapi.com/v1/dolares/oficial', {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`dolarapi ${res.status}`)
    const data = await res.json()
    const rate = Number(data.venta)
    if (!rate || rate <= 0) throw new Error('cotización inválida')
    last = { rate, updatedAt: data.fechaActualizacion }
  } catch (e) {
    console.error('getDolarOficial error:', e)
  }
  return last
}
