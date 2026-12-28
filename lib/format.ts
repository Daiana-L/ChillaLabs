export function formatARS(n: number): string {
  return '$ ' + Math.round(n).toLocaleString('es-AR', { maximumFractionDigits: 0 })
}

export function formatUSD(n: number): string {
  return 'US$ ' + n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// "20" -> "20 cm"; si ya trae unidad ("20 cm", "15x10 cm") se deja igual.
export function formatSize(size: string): string {
  const s = (size || '').trim()
  return /^\d+([.,]\d+)?$/.test(s) ? `${s} cm` : s
}
