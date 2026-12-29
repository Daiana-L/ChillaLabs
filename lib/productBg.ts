// Color de fondo de la foto de una figura (se ve detrás de la figura cuando la foto no ocupa todo el espacio:
// fotos verticales, con fondo transparente o mientras cargan). Vacío = "Automático" (el degradado de la web).
// Los dos colores que el panel guardaba por defecto antes de esta opción cuentan como "Automático".
const LEGACY_DEFAULTS = ['#f0e6ff', '#f5ebfd']
export const AUTO_BG_PICKER = '#E8F1F0'

export function customBg(bg?: string | null): string | undefined {
  if (!bg || !/^#[0-9a-f]{6}$/i.test(bg)) return undefined
  return LEGACY_DEFAULTS.includes(bg.toLowerCase()) ? undefined : bg
}

export const BG_PRESETS: { name: string; color: string }[] = [
  { name: 'Lavanda', color: '#EEE6FB' },
  { name: 'Menta', color: '#E6F4EC' },
  { name: 'Blanco', color: '#FFFFFF' },
  { name: 'Gris claro', color: '#F1F1F5' },
  { name: 'Durazno', color: '#FDEBE1' },
  { name: 'Oscuro', color: '#2A2238' },
  { name: 'Negro', color: '#0B0B0F' },
]
