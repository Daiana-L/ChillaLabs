import { Fragment, type ReactNode } from 'react'

/** Convierte **texto** en <strong>. Permite destacar lo importante en textos editables desde el admin. */
export function rich(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : <Fragment key={i}>{part}</Fragment>
  )
}
