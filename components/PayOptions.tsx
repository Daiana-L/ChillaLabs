'use client'
import { CreditCard, QrCode } from 'lucide-react'
import { formatARS } from '@/lib/format'
import type { CuotasInfo } from '@/lib/cuotas'

export type PayMode = 'split' | 'cuotas'

interface ChoiceProps { deposit: number; rest: number; cuotas: CuotasInfo | null; mode: PayMode; onMode: (m: PayMode) => void }

/** Modal "Pedí tu figura": acá se elige cómo pagar. Dos tarjetas, un texto corto cada una. */
export function PayChoice({ deposit, rest, cuotas, mode, onMode }: ChoiceProps) {
  const m: PayMode = cuotas ? mode : 'split'
  return (
    <div className="p-choice" role="radiogroup" aria-label="Cómo querés pagar">
      <button type="button" role="radio" aria-checked={m === 'split'} className={m === 'split' ? 'on' : ''} onClick={() => onMode('split')}>
        <i aria-hidden />
        <span><strong>Con seña</strong><small>Hoy {formatARS(deposit)} y {formatARS(rest)} al terminar</small></span>
      </button>
      {cuotas && (
        <button type="button" role="radio" aria-checked={m === 'cuotas'} className={m === 'cuotas' ? 'on' : ''} onClick={() => onMode('cuotas')}>
          <i aria-hidden />
          <span><strong>En {cuotas.count} cuotas</strong><small>{cuotas.count} de {formatARS(cuotas.each)} (total {formatARS(cuotas.total)}) con tarjeta de crédito Visa o Mastercard</small></span>
        </button>
      )}
    </div>
  )
}

/** Precio cuando se elige pagar en cuotas: reemplaza al bloque de seña + resto (no se mezclan). */
export function CuotasCard({ cuotas, onBack }: { cuotas: CuotasInfo; onBack?: () => void }) {
  return (
    <div className="p-cuotas">
      <span className="p-cuotas-tag"><CreditCard size={16} aria-hidden /> Pagás en {cuotas.count} cuotas con tarjeta</span>
      <div className="p-cuotas-main"><span>{cuotas.count} cuotas de</span><strong>{formatARS(cuotas.each)}</strong></div>
      <div className="p-cuotas-sub"><span>Total en cuotas</span><strong>{formatARS(cuotas.total)}</strong></div>
      <p className="p-cuotas-how"><QrCode size={16} aria-hidden /><span>Tarjeta de crédito <b>Visa</b> o <b>Mastercard</b>, pagando con <b>QR</b>.</span></p>
      {onBack && <button type="button" className="p-cuotas-back" onClick={onBack}>Prefiero pagar con seña</button>}
    </div>
  )
}
