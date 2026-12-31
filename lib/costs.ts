// Calculadora de presupuesto de figuras (resina). Todo en USD; la web lo pasa a pesos con el dólar de la tienda.
// Este archivo es puro (sin React ni servidor): lo usan el panel y la API de valores por defecto.

export type Seg = { mm: number; speed: number } // tramo del plato: distancia (mm) y velocidad (mm/min)

export interface CostSettings {
  // Impresión (Lychee)
  layerHeight: number        // mm
  baseLayers: number
  transitionLayers: number
  baseExposure: number       // s
  exposure: number           // s
  lightOff: number           // s, retardo de apagado de luz (se suma en cada capa)
  liftNormal: Seg[]
  retractNormal: Seg[]
  liftBase: Seg[]
  retractBase: Seg[]
  supportsExtraPct: number   // % de resina extra por soportes y base respecto del modelo
  hollowMm: number           // espesor de pared por defecto al ahuecar (Lychee: Thickness)
  hollowFitPct: number       // ajuste de la cáscara estimada (la real depende de la forma y de los agujeros de drenaje)
  baseHeightMm: number       // alto extra por soportes y base
  // Resina y film
  resinPerLiter: number
  filmPrice: number          // por hoja
  filmLifeLayers: number
  // Impresora (costo por hora)
  printerValue: number
  recoveryMonths: number
  hoursPerMonth: number
  avgPrintHours: number
  screenPrice: number
  screenLifeHours: number
  maintenanceYear: number
  printerKw: number
  electricityKwh: number
  printerHourManual: number | null // si lo completás, reemplaza el costo por hora calculado
  // Estación de lavado y curado
  stationValue: number
  stationMaintenanceYear: number
  washWatts: number
  cureWatts: number
  washMin: number
  cureMin: number
  // Consumibles por bandeja
  gloves: number
  wipes: number
  ipaPerLiter: number
  ipaMlPerWash: number
  ethanolPerLiter: number
  ethanolMlPerWash: number
  otherPerTray: number
  // Mano de obra y pintura
  laborRate: number          // por hora
  laborMinPerTray: number
  paintRate: number          // por hora
  paintMinutes: number       // tiempo de pintura por defecto (se puede cambiar en cada presupuesto)
  paintMaterials: number
  // Extras y márgenes
  packaging: number
  shipping: number
  failurePct: number
  overheadPct: number
  marginPct: number
  commissionPct: number
}

export const DEFAULT_COSTS: CostSettings = {
  layerHeight: 0.05, baseLayers: 5, transitionLayers: 10, baseExposure: 25, exposure: 3.2, lightOff: 0.5,
  liftNormal: [{ mm: 4, speed: 120 }, { mm: 4, speed: 360 }],
  retractNormal: [{ mm: 4, speed: 360 }, { mm: 4, speed: 120 }],
  liftBase: [{ mm: 4, speed: 80 }, { mm: 4, speed: 180 }],
  retractBase: [{ mm: 4, speed: 360 }, { mm: 4, speed: 80 }],
  supportsExtraPct: 20, hollowMm: 2.5, hollowFitPct: 85, baseHeightMm: 3,
  resinPerLiter: 40, filmPrice: 10, filmLifeLayers: 20000,
  printerValue: 900, recoveryMonths: 24, hoursPerMonth: 100, avgPrintHours: 6, screenPrice: 60, screenLifeHours: 1500,
  maintenanceYear: 90, printerKw: 0.05, electricityKwh: 0.15, printerHourManual: null,
  stationValue: 280, stationMaintenanceYear: 28, washWatts: 40, cureWatts: 40, washMin: 10, cureMin: 5,
  gloves: 0.35, wipes: 0.25, ipaPerLiter: 5, ipaMlPerWash: 100, ethanolPerLiter: 3.2, ethanolMlPerWash: 200, otherPerTray: 0,
  laborRate: 5, laborMinPerTray: 60, paintRate: 10, paintMinutes: 600, paintMaterials: 0,
  packaging: 0, shipping: 0, failurePct: 15, overheadPct: 10, marginPct: 50, commissionPct: 0,
}

const SEG_KEYS = ['liftNormal', 'retractNormal', 'liftBase', 'retractBase'] as const

const num = (v: unknown, d: number, min = 0) => {
  const x = typeof v === 'string' ? Number(v.replace(',', '.')) : v
  return typeof x === 'number' && Number.isFinite(x) && x >= min ? x : d
}

function segs(v: unknown, d: Seg[]): Seg[] {
  if (!Array.isArray(v)) return d
  const out = v.slice(0, 4).map(s => ({ mm: num((s as Seg)?.mm, 0), speed: num((s as Seg)?.speed, 0) }))
  return out.length ? out : d
}

/** Mezcla lo guardado con los valores por defecto, descartando cualquier dato inválido. */
export function sanitizeCosts(raw: unknown): CostSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: Record<string, unknown> = { ...DEFAULT_COSTS }
  for (const k of Object.keys(DEFAULT_COSTS) as (keyof CostSettings)[]) {
    if ((SEG_KEYS as readonly string[]).includes(k)) out[k] = segs(r[k], DEFAULT_COSTS[k] as Seg[])
    else if (k === 'printerHourManual') out[k] = r[k] === null || r[k] === undefined || r[k] === '' ? null : num(r[k], 0)
    else out[k] = num(r[k], DEFAULT_COSTS[k] as number)
  }
  const s = out as unknown as CostSettings
  if (s.layerHeight <= 0) s.layerHeight = DEFAULT_COSTS.layerHeight
  return s
}

// ───────── Tiempo y resina estimados ─────────

const motion = (list: Seg[]) => list.reduce((a, s) => a + (s.speed > 0 ? (s.mm / s.speed) * 60 : 0), 0)

/** Segundos que tarda una capa: exposición + apagado de luz + subir y bajar el plato. */
export function layerSeconds(s: CostSettings, kind: 'normal' | 'base'): number {
  return kind === 'base'
    ? s.baseExposure + s.lightOff + motion(s.liftBase) + motion(s.retractBase)
    : s.exposure + s.lightOff + motion(s.liftNormal) + motion(s.retractNormal)
}

export function estimateHours(s: CostSettings, layers: number): number {
  if (layers <= 0) return 0
  const base = layerSeconds(s, 'base'), normal = layerSeconds(s, 'normal')
  const nBase = Math.min(layers, Math.round(s.baseLayers))
  const nTrans = Math.min(layers - nBase, Math.round(s.transitionLayers))
  const nNormal = Math.max(0, layers - nBase - nTrans)
  // las capas de transición pasan linealmente de la exposición base a la normal
  const trans = nTrans * ((base + normal) / 2)
  return (nBase * base + trans + nNormal * normal) / 3600
}

// ───────── Costo de impresora y estación ─────────

export interface PrinterHour { recovery: number; screen: number; maintenance: number; power: number; total: number }

export function printerHourly(s: CostSettings): PrinterHour {
  const recovery = s.hoursPerMonth > 0 && s.recoveryMonths > 0 ? s.printerValue / (s.hoursPerMonth * s.recoveryMonths) : 0
  const screen = s.screenLifeHours > 0 ? s.screenPrice / s.screenLifeHours : 0
  const maintenance = s.hoursPerMonth > 0 ? s.maintenanceYear / (s.hoursPerMonth * 12) : 0
  const power = s.printerKw * s.electricityKwh
  return { recovery, screen, maintenance, power, total: s.printerHourManual ?? recovery + screen + maintenance + power }
}

/** Parte de la estación (lavado y curado) que le toca a cada bandeja, más su consumo de luz. */
export function stationPerTray(s: CostSettings): { fixed: number; energy: number; total: number } {
  const traysPerMonth = s.avgPrintHours > 0 ? s.hoursPerMonth / s.avgPrintHours : 0
  const fixed = traysPerMonth > 0
    ? (s.recoveryMonths > 0 ? s.stationValue / (traysPerMonth * s.recoveryMonths) : 0) + s.stationMaintenanceYear / (traysPerMonth * 12)
    : 0
  const energy = ((s.washWatts / 1000) * (s.washMin / 60) + (s.cureWatts / 1000) * (s.cureMin / 60)) * s.electricityKwh
  return { fixed, energy, total: fixed + energy }
}

// ───────── STL ─────────

export interface StlInfo { volumeMl: number; areaMm2: number; sizeMm: [number, number, number]; triangles: number }

/** Lee un STL (binario o ASCII) y calcula su volumen en ml (asume que el modelo está en mm). */
export function parseSTL(buf: ArrayBuffer): StlInfo {
  let vol = 0, area = 0, tri = 0
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  const add = (a: number[], b: number[], c: number[]) => {
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    area += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
    for (const p of [a, b, c]) for (let i = 0; i < 3; i++) { if (p[i] < min[i]) min[i] = p[i]; if (p[i] > max[i]) max[i] = p[i] }
    tri++
  }
  const dv = new DataView(buf)
  const n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0
  if (buf.byteLength >= 84 && 84 + n * 50 === buf.byteLength) {
    for (let i = 0; i < n; i++) {
      const o = 84 + i * 50 + 12
      const v = (k: number) => [dv.getFloat32(o + k * 12, true), dv.getFloat32(o + k * 12 + 4, true), dv.getFloat32(o + k * 12 + 8, true)]
      add(v(0), v(1), v(2))
    }
  } else {
    const text = new TextDecoder().decode(buf)
    const re = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g
    const pts: number[][] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      pts.push([Number(m[1]), Number(m[2]), Number(m[3])])
      if (pts.length === 3) { add(pts[0], pts[1], pts[2]); pts.length = 0 }
    }
  }
  if (!tri || !Number.isFinite(vol)) throw new Error('No pude leer ese archivo. Tiene que ser un STL (binario o de texto).')
  return { volumeMl: Math.abs(vol) / 1000, areaMm2: area, sizeMm: [max[0] - min[0], max[1] - min[1], max[2] - min[2]], triangles: tri }
}

/** Suma varias piezas de una misma figura: el volumen se suma y el alto que manda es el de la pieza más alta. */
export function combineStl(list: StlInfo[]): StlInfo {
  return {
    volumeMl: list.reduce((a, p) => a + p.volumeMl, 0),
    sizeMm: [Math.max(...list.map(p => p.sizeMm[0])), Math.max(...list.map(p => p.sizeMm[1])), Math.max(...list.map(p => p.sizeMm[2]))],
    areaMm2: list.reduce((a, p) => a + p.areaMm2, 0),
    triangles: list.reduce((a, p) => a + p.triangles, 0),
  }
}

export interface Estimate { ml: number; layers: number; hours: number; heightMm: number; solidMl: number; modelMl: number }

/** Resina de una pieza ahuecada: superficie × espesor de pared (con un ajuste), sin pasarse del volumen macizo. */
export function shellMl(info: StlInfo, k: number, hollowMm: number, fitPct: number): number {
  const solid = info.volumeMl * k ** 3
  if (hollowMm <= 0) return solid
  return Math.min(solid, (info.areaMm2 * k * k * hollowMm * (fitPct / 100)) / 1000)
}

/** Estima resina, capas y horas a partir de las piezas del STL (escala en %). Todas van juntas en la bandeja, así que el alto
 *  es el de la más alta; con más de una bandeja se supone la misma altura en cada una. Con `hollowMm` > 0 se calcula la cáscara
 *  hueca pieza por pieza (las finas quedan macizas). Es una aproximación: Lychee da los números exactos. */
export function estimateFromParts(s: CostSettings, parts: StlInfo[], scalePct: number, trays = 1, hollowMm = 0): Estimate {
  const k = Math.max(0.01, scalePct / 100)
  const n = Math.max(1, Math.round(trays) || 1)
  const tallest = Math.max(0, ...parts.map(p => p.sizeMm[2]))
  const heightMm = tallest * k + s.baseHeightMm
  const perTray = Math.max(1, Math.ceil(heightMm / s.layerHeight))
  const solidMl = parts.reduce((a, p) => a + p.volumeMl * k ** 3, 0)
  const modelMl = parts.reduce((a, p) => a + shellMl(p, k, hollowMm, s.hollowFitPct), 0)
  return { ml: modelMl * (1 + s.supportsExtraPct / 100), layers: perTray * n, hours: estimateHours(s, perTray) * n, heightMm, solidMl, modelMl }
}

// ───────── Presupuesto ─────────

export interface BudgetInput {
  ml: number; layers: number; hours: number
  trays: number
  paintMinutes: number
  laborMinutes: number
  packaging: number
  shipping: number
  marginPct: number
}

export interface Line { label: string; usd: number; note?: string }

export interface Breakdown {
  lines: Line[]
  production: number      // resina + impresora + film + consumibles + estación + mano de obra
  failures: number
  ownCost: number         // costo propio (con fallas, extras y overhead)
  paint: number           // pintura (materiales + mano de obra de pintura)
  margin: number
  commission: number
  price: number           // precio final sugerido
  profit: number          // lo que te queda (precio − costos)
  printerPerHour: number
}

export function computeBudget(s: CostSettings, b: BudgetInput): Breakdown {
  const trays = Math.max(1, Math.round(b.trays) || 1)
  const ph = printerHourly(s).total
  const st = stationPerTray(s)

  const resin = (s.resinPerLiter / 1000) * b.ml
  const printer = b.hours * ph
  const film = s.filmLifeLayers > 0 ? (s.filmPrice / s.filmLifeLayers) * b.layers : 0
  const consumables = trays * (
    s.gloves + s.wipes + s.otherPerTray
    + (s.ipaPerLiter / 1000) * s.ipaMlPerWash + (s.ethanolPerLiter / 1000) * s.ethanolMlPerWash)
  const station = trays * st.total
  const labor = trays * (b.laborMinutes / 60) * s.laborRate
  const production = resin + printer + film + consumables + station + labor

  const failures = production * (s.failurePct / 100)
  const extras = b.packaging + b.shipping
  const direct = production + failures + extras
  const overhead = direct * (s.overheadPct / 100)
  const ownCost = direct + overhead

  const paint = s.paintMaterials + (b.paintMinutes / 60) * s.paintRate
  const m = b.marginPct / 100
  const ownMargin = ownCost * m, paintMargin = paint * m
  const c = Math.min(0.95, s.commissionPct / 100)
  const ownFinal = (ownCost + ownMargin) / (1 - c)
  const price = ownFinal + paint + paintMargin
  const commission = ownFinal - (ownCost + ownMargin)

  return {
    lines: [
      { label: 'Resina', usd: resin, note: `${fmtNum(b.ml)} ml` },
      { label: 'Impresora', usd: printer, note: `${fmtNum(b.hours)} h × ${fmtUsd(ph)}/h` },
      { label: 'Film ACF', usd: film, note: `${Math.round(b.layers)} capas` },
      { label: 'Consumibles', usd: consumables, note: 'guantes, toallas, IPA, etanol' },
      { label: 'Lavado y curado', usd: station },
      { label: 'Tu mano de obra', usd: labor, note: `${Math.round(b.laborMinutes)} min` },
      { label: 'Fallas', usd: failures, note: `${s.failurePct}%` },
      ...(extras > 0 ? [{ label: 'Embalaje y envío', usd: extras }] : []),
      { label: 'Imprevistos', usd: overhead, note: `${s.overheadPct}%` },
      { label: 'Pintura', usd: paint, note: `${Math.round(b.paintMinutes)} min × ${fmtUsd(s.paintRate)}/h` },
      { label: 'Margen de ganancia', usd: ownMargin + paintMargin, note: `${b.marginPct}%` },
      ...(commission > 0 ? [{ label: 'Comisión', usd: commission, note: `${s.commissionPct}%` }] : []),
    ],
    production, failures, ownCost, paint, margin: ownMargin + paintMargin, commission, price,
    profit: price - ownCost - paint - commission, printerPerHour: ph,
  }
}

export const fmtUsd = (n: number) => `US$ ${n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const fmtNum = (n: number, d = 1) => n.toLocaleString('es-AR', { maximumFractionDigits: d })
