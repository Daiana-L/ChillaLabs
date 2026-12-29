// Eventos de analítica (Microsoft Clarity). Si Clarity no está cargado (sin ID, panel admin, bloqueador de anuncios), no hace nada.
type ClarityFn = (...args: unknown[]) => void
declare global { interface Window { clarity?: ClarityFn } }

/** Marca un evento en las grabaciones de Clarity. Usá nombres en snake_case. */
export function track(event: string, tags?: Record<string, string | number | boolean | undefined>) {
  if (typeof window === 'undefined' || typeof window.clarity !== 'function') return
  try {
    if (tags) for (const [k, v] of Object.entries(tags)) if (v !== undefined && v !== '') window.clarity('set', k, String(v))
    window.clarity('event', event)
  } catch { /* la analítica nunca debe romper la tienda */ }
}
