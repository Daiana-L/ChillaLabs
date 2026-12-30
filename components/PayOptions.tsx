'use client'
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
