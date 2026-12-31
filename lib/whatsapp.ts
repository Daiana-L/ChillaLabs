import { formatSize, formatARS } from '@/lib/format'

export const WHATSAPP_NUMBER = '5491126394330' // +54 9 11 2639-4330

export function waLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

export const WA_GENERAL_MESSAGE =
  'Hola ChillaLabs! Quiero encargar una figura personalizada. Te cuento la idea:'

export function waProductMessage(p: { name: string; series: string; size: string }, url: string, discount?: { code: string; percent: number }, cuotas?: { count: number; each: number; total: number }, fullPay?: boolean): string {
  const base = `Hola ChillaLabs! Quiero encargar esta figura: ${p.name} (${p.series}), ${formatSize(p.size)}.`
  const code = discount ? `\nTengo un código de descuento: ${discount.code} (${discount.percent}% off)` : ''
  const pago = cuotas ? `\nQuiero pagar todo en ${cuotas.count} cuotas con tarjeta de crédito Visa o Mastercard, con QR: ${cuotas.count} cuotas de ${formatARS(cuotas.each)} (total ${formatARS(cuotas.total)}).` : ''
  const unico = !cuotas && fullPay ? '\nQuiero pagarla completa, en un solo pago.' : ''
  return `${base}${code}${pago}${unico}\n${url}`
}
