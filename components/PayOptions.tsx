'use client'
import { formatARS } from '@/lib/format'
import type { CuotasInfo } from '@/lib/cuotas'

export type PayMode = 'split' | 'cuotas'

interface Props { deposit: number; rest: number; cuotas: CuotasInfo | null; mode: PayMode; onMode: (m: PayMode) => void }

/** Forma de pago: seña 50 % + resto, o todo en cuotas con tarjeta. Una sola opción visible a la vez. */
export default function PayOptions({ deposit, rest, cuotas, mode, onMode }: Props) {
  const m: PayMode = cuotas ? mode : 'split'
  return (
    <div className="p-pay">
      {cuotas && (
        <div className="p-pay-tabs" role="tablist" aria-label="Forma de pago">
          <button type="button" role="tab" aria-selected={m === 'split'} className={m === 'split' ? 'on' : ''} onClick={() => onMode('split')}>2 pagos</button>
          <button type="button" role="tab" aria-selected={m === 'cuotas'} className={m === 'cuotas' ? 'on' : ''} onClick={() => onMode('cuotas')}>{cuotas.count} cuotas</button>
        </div>
      )}
      {m === 'split' || !cuotas ? (
        <div className="p-pay-body">
          <div className="p-pay-main"><span>Seña para empezar <em>50%</em></span><strong>{formatARS(deposit)}</strong></div>
          <div className="p-pay-sub"><span>Resto al finalizar</span><strong>{formatARS(rest)}</strong></div>
        </div>
      ) : (
        <div className="p-pay-body">
          <div className="p-pay-main"><span>{cuotas.count} cuotas de</span><strong>{formatARS(cuotas.each)}</strong></div>
          <div className="p-pay-sub"><span>Total · pagás todo ahora</span><strong>{formatARS(cuotas.total)}</strong></div>
          <p className="p-pay-note">Con tarjeta de crédito <strong>Visa</strong> o <strong>Mastercard</strong></p>
        </div>
      )}
    </div>
  )
}
