'use client'
import { CreditCard, QrCode } from 'lucide-react'
import { formatARS } from '@/lib/format'
import type { CuotasInfo } from '@/lib/cuotas'

/** 'split' = con seña (2 pagos) · 'full' = pago único (figuras sin seña) · 'cuotas' = 3 cuotas con tarjeta */
export type PayMode = 'split' | 'full' | 'cuotas'

interface ChoiceProps { deposit: number; rest: number; cuotas: CuotasInfo | null; mode: PayMode; onMode: (m: PayMode) => void; noSplit?: boolean; total?: number }

/** Modal "Pedí tu figura": acá se elige cómo pagar. Dos tarjetas, un texto corto cada una. */
export function PayChoice({ deposit, rest, cuotas, mode, onMode, noSplit, total }: ChoiceProps) {
  const first: PayMode = noSplit ? 'full' : 'split'
  const m: PayMode = cuotas && mode === 'cuotas' ? 'cuotas' : first
  return (
    <div className="p-choice" role="radiogroup" aria-label="Cómo querés pagar">
      <button type="button" role="radio" aria-checked={m === first} className={m === first ? 'on' : ''} onClick={() => onMode(first)}>
        <i aria-hidden />
        {noSplit
          ? <span><strong>Pago único</strong><small>Pagás {formatARS(total ?? deposit + rest)} de una sola vez</small></span>
          : <span><strong>Con seña</strong><small>Hoy {formatARS(deposit)} y {formatARS(rest)} al terminar</small></span>}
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
export function CuotasCard({ cuotas, onBack, noSplit }: { cuotas: CuotasInfo; onBack?: () => void; noSplit?: boolean }) {
  return (
    <div className="p-cuotas">
      <span className="p-cuotas-tag"><CreditCard size={16} aria-hidden /> Pagás en {cuotas.count} cuotas con tarjeta</span>
      <div className="p-cuotas-main"><span>{cuotas.count} cuotas de</span><strong>{formatARS(cuotas.each)}</strong></div>
      <div className="p-cuotas-sub"><span>Total en cuotas</span><strong>{formatARS(cuotas.total)}</strong></div>
      <p className="p-cuotas-how"><QrCode size={16} aria-hidden /><span>Tarjeta de crédito <b>Visa</b> o <b>Mastercard</b>, pagando con <b>QR</b>.</span></p>
      {onBack && <button type="button" className="p-cuotas-back" onClick={onBack}>{noSplit ? 'Prefiero pagar todo junto' : 'Prefiero pagar con seña'}</button>}
    </div>
  )
}
