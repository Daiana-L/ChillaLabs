// Pago con tarjeta en cuotas (Nave). El precio en cuotas se calcula "hacia atrás":
// si Nave descuenta una tasa t del total cobrado, para recibir el precio completo hay que cobrar precio / (1 − t).
export const CUOTAS_COUNT = 3

export interface CuotasInfo { count: number; each: number; total: number }

/** Total y valor de cada cuota para que a la tienda le llegue `price` completo. `ratePct` es la tasa total de Nave (con IVA), en %. */
export function cuotasOf(price: number, ratePct: number, count = CUOTAS_COUNT): CuotasInfo | null {
  if (!(price > 0) || !Number.isFinite(ratePct) || ratePct < 0 || ratePct >= 60) return null
  const total = Math.ceil(price / (1 - ratePct / 100))
  const each = Math.ceil(total / count)
  return { count, each, total: each * count }
}
