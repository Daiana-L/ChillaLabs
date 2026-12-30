// La descripción de una figura puede tener varios párrafos (separados por una línea en blanco):
//  · el PRIMERO es el texto que muestra Google (corto, ~155 caracteres)
//  · el resto cuenta sobre el personaje y la figura
// Las descripciones de un solo párrafo siguen funcionando igual que siempre.
export const GOOGLE_MAX = 155

export function descParagraphs(desc?: string | null): string[] {
  return (desc ?? '').split(/\n\s*\n/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean)
}

/** Texto para la meta description de Google: el primer párrafo, sin pasarse del límite. */
export function googleSnippet(desc: string | undefined, max = 158): string {
  const first = descParagraphs(desc)[0] ?? ''
  if (first.length <= max) return first
  const cut = first.slice(0, max - 1)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 30)).trimEnd() + '…'
}
