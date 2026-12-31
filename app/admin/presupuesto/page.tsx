'use client'
import { useEffect, useMemo, useState } from 'react'
import { FolderOpen, Plus, X, Copy, Check, Save, RotateCcw, FileBox } from 'lucide-react'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'
import {
  CostSettings, DEFAULT_COSTS, Seg, StlInfo, combineStl, computeBudget, estimateFromParts, estimateHours,
  fmtNum, fmtUsd, layerSeconds, parseSTL, printerHourly, sanitizeCosts, stationPerTray,
} from '@/lib/costs'

const MAX_STL_MB = 300
const toTxt = (n: number) => String(Math.round(n * 1e6) / 1e6).replace('.', ',')
const opt = (t: string): number | null => {
  const x = Number(t.replace(',', '.'))
  return t.trim() !== '' && Number.isFinite(x) && x >= 0 ? x : null
}

/** Campo numérico que deja escribir "0," o vaciar el campo sin pelearse con el valor. */
function NumField({ id, label, value, onChange, suffix, hint, nullable, placeholder }: {
  id: string; label: string; value: number | null; onChange: (n: number | null) => void
  suffix?: string; hint?: string; nullable?: boolean; placeholder?: string
}) {
  // mientras escribís se muestra tu texto; si no, el valor guardado (así "0," o el campo vacío no se pisan)
  const [draft, setDraft] = useState<string | null>(null)
  // el texto a medio escribir solo se muestra mientras coincide con el valor real: si el valor cambia desde afuera (ej: "Descartar"), gana el valor
  const draftOk = draft !== null && (draft.trim() === '' ? (nullable ? value === null : true) : opt(draft) === value)
  const shown = draftOk ? (draft as string) : (value === null ? '' : toTxt(value))
  return (
    <div className="a-field">
      <label htmlFor={id}>{label}{suffix && <span className="a-unit"> · {suffix}</span>}</label>
      <input id={id} className="a-input" inputMode="decimal" value={shown} placeholder={placeholder}
        onFocus={() => setDraft(shown)}
        onBlur={() => setDraft(null)}
        onChange={e => {
          const t = e.target.value; setDraft(t)
          if (t.trim() === '' && nullable) return onChange(null)
          const x = opt(t); if (x !== null) onChange(x)
        }} />
      {hint && <small className="a-hint">{hint}</small>}
    </div>
  )
}

function Fold({ title, sub, children, open }: { title: string; sub?: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="a-fold" open={open}>
      <summary><b>{title}</b>{sub && <small>{sub}</small>}</summary>
      <div className="a-fold-body">{children}</div>
    </details>
  )
}

function SegRows({ id, label, list, onChange }: { id: string; label: string; list: Seg[]; onChange: (l: Seg[]) => void }) {
  const upd = (i: number, k: keyof Seg, v: number) => onChange(list.map((s, j) => (j === i ? { ...s, [k]: v } : s)))
  return (
    <div className="a-mv">
      <span className="a-mv-t">{label}</span>
      {list.map((s, i) => (
        <div className="a-mv-r" key={i}>
          <NumField id={`${id}-m${i}`} label={`Tramo ${i + 1}`} suffix="mm" value={s.mm} onChange={v => upd(i, 'mm', v ?? 0)} />
          <NumField id={`${id}-v${i}`} label="Velocidad" suffix="mm/min" value={s.speed} onChange={v => upd(i, 'speed', v ?? 0)} />
        </div>
      ))}
    </div>
  )
}

export default function PresupuestoPage() {
  const [settings, setSettings] = useState<CostSettings>(DEFAULT_COSTS)
  const [saved, setSaved] = useState<string | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // presupuesto actual
  const [name, setName] = useState('')
  type Part = { key: string; name: string; info: StlInfo }
  const [parts, setParts] = useState<Part[]>([])
  const [autoName, setAutoName] = useState('')
  const [reading, setReading] = useState(false)
  const [stlErr, setStlErr] = useState('')
  const [scale, setScale] = useState('100')
  const [mlTxt, setMlTxt] = useState(''), [layersTxt, setLayersTxt] = useState(''), [hoursTxt, setHoursTxt] = useState('')
  const [traysTxt, setTraysTxt] = useState('1')
  const [hollowOn, setHollowOn] = useState(true), [hollowTxt, setHollowTxt] = useState('')
  const [paintTxt, setPaintTxt] = useState(''), [laborTxt, setLaborTxt] = useState('')
  const [packTxt, setPackTxt] = useState(''), [shipTxt, setShipTxt] = useState(''), [marginTxt, setMarginTxt] = useState('')
  const [copied, setCopied] = useState(false)

  const load = () => fetch('/api/admin/costs', { credentials: 'include' }).then(r => (r.ok ? r.json() : null))
    .then(d => { if (d) { const s = sanitizeCosts(d); setSettings(s); setSaved(JSON.stringify(s)); setLoadError(false) } else setLoadError(true) })
    .catch(() => setLoadError(true))
  useEffect(() => { load() }, [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t) }, [msg])

  const dirty = saved !== null && JSON.stringify(settings) !== saved
  const set = <K extends keyof CostSettings>(k: K, v: CostSettings[K]) => setSettings(s => ({ ...s, [k]: v }))
  const nf = (k: keyof CostSettings) => (v: number | null) => set(k, (v ?? 0) as never)

  const save = async () => {
    setBusy(true); setError(null)
    try {
      const res = await fetch('/api/admin/costs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(settings) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'No se pudo guardar. Revisá tu conexión y probá de nuevo.'); return }
      const s = sanitizeCosts(data); setSettings(s); setSaved(JSON.stringify(s)); setMsg('Valores guardados. Se usan en todos los presupuestos.')
    } catch { setError('No se pudo guardar. Revisá tu conexión y probá de nuevo.') } finally { setBusy(false) }
  }
  const discard = () => { if (saved) setSettings(JSON.parse(saved)) }

  // Una carpeta reemplaza las piezas (es otra figura); "sumar archivos" agrega piezas sueltas a las que ya están.
  const addFiles = async (list: FileList | null, replace: boolean) => {
    const files = Array.from(list ?? [])
    if (!files.length) return
    setStlErr('')
    const stls = files.filter(f => /\.stl$/i.test(f.name))
    if (!stls.length) return setStlErr('No encontré archivos .stl en lo que elegiste.')
    setReading(true)
    const ok: Part[] = [], bad: string[] = []
    for (const f of stls) {
      if (f.size > MAX_STL_MB * 1024 * 1024) { bad.push(f.name); continue }
      try { ok.push({ key: `${f.webkitRelativePath || f.name}|${f.size}`, name: f.name, info: parseSTL(await f.arrayBuffer()) }) }
      catch { bad.push(f.name) }
    }
    setReading(false)
    if (bad.length) setStlErr(`No pude leer ${bad.length === 1 ? 'esta pieza' : 'estas piezas'}: ${bad.slice(0, 4).join(', ')}${bad.length > 4 ? ` y ${bad.length - 4} más` : ''}. El resto se sumó.`)
    else if (stls.length < files.length) setStlErr(`Ignoré ${files.length - stls.length} archivo(s) que no son STL.`)
    if (!ok.length) return
    setParts(prev => {
      const base = replace ? [] : prev
      const seen = new Set(base.map(p => p.key))
      return [...base, ...ok.filter(p => !seen.has(p.key))]
    })
    const folder = replace ? (stls[0].webkitRelativePath || '').split('/')[0] : ''
    const guess = folder || (ok.length === 1 && !parts.length ? ok[0].name.replace(/\.stl$/i, '') : '')
    if (guess && (!name.trim() || name === autoName)) { setName(guess); setAutoName(guess) }
  }

  // ───── cálculo ─────
  const scaleN = opt(scale) ?? 100
  const stl = useMemo(() => (parts.length ? combineStl(parts.map(p => p.info)) : null), [parts])
  const trays = Math.max(1, Math.round(opt(traysTxt) ?? 1))
  const hollowMm = hollowOn ? (opt(hollowTxt) ?? settings.hollowMm) : 0
  const est = useMemo(() => (parts.length ? estimateFromParts(settings, parts.map(p => p.info), scaleN, trays, hollowMm) : null), [parts, settings, scaleN, trays, hollowMm])
  const ml = opt(mlTxt) ?? est?.ml ?? 0
  const layers = Math.round(opt(layersTxt) ?? est?.layers ?? 0)
  const hours = opt(hoursTxt) ?? (layers > 0 ? estimateHours(settings, layers) : 0)
  const input = {
    ml, layers, hours, trays: opt(traysTxt) ?? 1,
    paintMinutes: opt(paintTxt) ?? settings.paintMinutes,
    laborMinutes: opt(laborTxt) ?? settings.laborMinPerTray,
    packaging: opt(packTxt) ?? settings.packaging,
    shipping: opt(shipTxt) ?? settings.shipping,
    marginPct: opt(marginTxt) ?? settings.marginPct,
  }
  const b = useMemo(() => computeBudget(settings, input), [settings, ml, layers, hours, traysTxt, paintTxt, laborTxt, packTxt, shipTxt, marginTxt]) // eslint-disable-line react-hooks/exhaustive-deps
  const ph = printerHourly(settings), st = stationPerTray(settings)
  const missing = ml <= 0 || layers <= 0

  const copy = async () => {
    const lines = [
      `Presupuesto: ${name.trim() || '(sin nombre)'}`,
      stl ? `STL: ${parts.length} pieza${parts.length === 1 ? '' : 's'} · ${fmtNum(stl.volumeMl)} ml en total · la más alta ${fmtNum(stl.sizeMm[2], 0)} mm · escala ${fmtNum(scaleN, 0)}% · ${hollowMm > 0 ? `ahuecado ${fmtNum(hollowMm)} mm` : 'maciza'}` : 'Sin STL',
      `Resina: ${fmtNum(ml)} ml${opt(mlTxt) !== null ? ' (Lychee)' : ' (estimado)'} · Capas: ${layers}${opt(layersTxt) !== null ? ' (Lychee)' : ' (estimado)'} · Horas: ${fmtNum(hours, 2)}${opt(hoursTxt) !== null ? ' (Lychee)' : ' (estimado)'}`,
      `Pintura: ${Math.round(input.paintMinutes)} min · Mano de obra: ${Math.round(input.laborMinutes)} min · Bandejas: ${input.trays} · Margen: ${input.marginPct}%`,
      '',
      ...b.lines.map(l => `${l.label}: ${fmtUsd(l.usd)}${l.note ? ` (${l.note})` : ''}`),
      '',
      `Costo propio: ${fmtUsd(b.ownCost)} · Pintura: ${fmtUsd(b.paint)}`,
      `Precio sugerido: ${fmtUsd(b.price)} (redondeado US$ ${Math.ceil(b.price)})`,
    ]
    try { await navigator.clipboard.writeText(lines.join('\n')); setCopied(true); setTimeout(() => setCopied(false), 2200) }
    catch { setError('No se pudo copiar. Seleccioná el detalle y copialo a mano.') }
  }

  return (
    <>
      <AdminHeader title="Presupuesto" subtitle="Calculá el precio de una figura a partir de su STL · todo en dólares" />
      <p className="a-note">Los valores de abajo son una estimación. Si tenés los números exactos de Lychee (ml, capas, horas), escribilos y se usan en lugar del cálculo.</p>

      {msg && <div className="a-alert ok" role="status"><Check size={18} /><div><b>{msg}</b></div></div>}
      {error && <ErrorAlert title="No se pudo completar la acción" message={error} />}
      {loadError && <ErrorAlert title="No se pudieron cargar tus valores por defecto" message="Estás viendo los valores de ejemplo. Revisá tu conexión antes de guardar."><button className="a-btn-outline a-btn-sm" onClick={load}>Reintentar</button></ErrorAlert>}

      <div className="a-bud">
        <div className="a-bud-main">
          <section className="a-card">
            <h2>1 · El modelo</h2>
            <div className="a-form-grid">
              <div className="a-field full"><label htmlFor="b-name">Nombre de la figura</label>
                <input id="b-name" className="a-input" value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Frieren" /></div>
              <div className="a-field full">
                <span className="a-label">Piezas de la figura (STL)</span>
                <div className="a-pick">
                  <input id="b-stl-dir" type="file" className="a-file" multiple {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                    onChange={e => { addFiles(e.target.files, true); e.target.value = '' }} />
                  <label className="a-drop" htmlFor="b-stl-dir"><FolderOpen size={20} /><span>Elegir carpeta<small>Suma todas las piezas .stl que tenga</small></span></label>
                  <input id="b-stl-files" type="file" accept=".stl,model/stl" multiple className="a-file"
                    onChange={e => { addFiles(e.target.files, false); e.target.value = '' }} />
                  <label className="a-drop" htmlFor="b-stl-files"><Plus size={20} /><span>Sumar archivos<small>Una o varias piezas sueltas</small></span></label>
                </div>
                <small className="a-hint">Se leen en tu navegador, no se suben a ningún lado.{reading ? ' Leyendo las piezas…' : ''}</small>
                {stlErr && <small className="a-hint err">{stlErr}</small>}
              </div>
              {stl && <div className="a-stl full"><FileBox size={18} />
                <span><b>{parts.length} pieza{parts.length === 1 ? '' : 's'}</b> · <b>{fmtNum(stl.volumeMl)} ml</b> en total · la más alta mide <b>{fmtNum(stl.sizeMm[2], 0)} mm</b>{hollowMm > 0 && est && <> · ahuecado de {fmtNum(hollowMm)} mm: unos <b>{fmtNum(est.modelMl)} ml</b> en vez de {fmtNum(est.solidMl)} macizos</>}</span></div>}
              {parts.length > 0 && (
                <div className="a-parts full" role="list" aria-label="Piezas cargadas">
                  {parts.map(p => (
                    <div className="a-part" role="listitem" key={p.key}>
                      <span className="a-part-n" title={p.name}>{p.name}</span>
                      <small>{fmtNum(p.info.volumeMl)} ml · {fmtNum(p.info.sizeMm[2], 0)} mm de alto</small>
                      <button type="button" className="a-icon-btn sm" onClick={() => setParts(l => l.filter(x => x.key !== p.key))} aria-label={`Quitar ${p.name}`}><X size={14} /></button>
                    </div>
                  ))}
                  <button type="button" className="a-link" onClick={() => setParts([])}>Quitar todas</button>
                </div>
              )}
              <NumField id="b-scale" label="Escala del modelo" suffix="%" value={opt(scale) ?? 100} onChange={v => setScale(String(v ?? 100))} hint="100 si lo vas a imprimir tal cual está el archivo." />
              <NumField id="b-trays" label="Bandejas" value={opt(traysTxt) ?? 1} onChange={v => setTraysTxt(String(v ?? 1))} hint="Cuántas tandas de impresión lleva." />
              <label className="a-field a-switch-row full"><span><b>Ahuecar el modelo (hollow)</b><small>Calcula la resina de una cáscara hueca, como en Lychee. Apagalo si la imprimís maciza.</small></span>
                <input type="checkbox" className="a-switch" checked={hollowOn} onChange={e => setHollowOn(e.target.checked)} /></label>
              {hollowOn && <NumField id="b-hollow" label="Espesor de pared" suffix="mm" nullable value={opt(hollowTxt)} onChange={v => setHollowTxt(v === null ? '' : String(v))} placeholder={String(settings.hollowMm)} hint="El mismo valor que pusiste en Lychee (Thickness)." />}
            </div>
          </section>

          <section className="a-card">
            <h2>2 · Impresión</h2>
            <p className="a-sub">Si ya laminaste en Lychee, completá lo que te muestra. Lo que dejes vacío se estima.</p>
            <div className="a-form-grid a-g3">
              <NumField id="b-ml" label="Resina" suffix="ml" nullable value={opt(mlTxt)} onChange={v => setMlTxt(v === null ? '' : String(v))} placeholder={est ? fmtNum(est.ml) : '—'} hint={opt(mlTxt) !== null ? 'De Lychee' : est ? (hollowMm > 0 ? 'Estimado (ahuecado y con soportes)' : 'Estimado (con soportes)') : 'Subí el STL o escribilo'} />
              <NumField id="b-layers" label="Capas" nullable value={opt(layersTxt)} onChange={v => setLayersTxt(v === null ? '' : String(v))} placeholder={est ? String(est.layers) : '—'} hint={opt(layersTxt) !== null ? 'De Lychee' : est ? 'Estimado' : 'Subí el STL o escribilo'} />
              <NumField id="b-hours" label="Horas" suffix="h" nullable value={opt(hoursTxt)} onChange={v => setHoursTxt(v === null ? '' : String(v))} placeholder={layers > 0 ? fmtNum(hours, 2) : '—'} hint={opt(hoursTxt) !== null ? 'De Lychee' : layers > 0 ? 'Estimado con tus tiempos' : 'Se calcula con las capas'} />
            </div>
          </section>

          <section className="a-card">
            <h2>3 · Esta figura</h2>
            <p className="a-sub">Cada campo arranca con tu valor por defecto. Cambialo solo si esta figura es distinta.</p>
            <div className="a-form-grid a-g3">
              <NumField id="b-paint" label="Tiempo de pintura" suffix="min" nullable value={opt(paintTxt)} onChange={v => setPaintTxt(v === null ? '' : String(v))} placeholder={String(settings.paintMinutes)} />
              <NumField id="b-labor" label="Tu mano de obra" suffix="min" nullable value={opt(laborTxt)} onChange={v => setLaborTxt(v === null ? '' : String(v))} placeholder={String(settings.laborMinPerTray)} hint="Por bandeja" />
              <NumField id="b-margin" label="Margen" suffix="%" nullable value={opt(marginTxt)} onChange={v => setMarginTxt(v === null ? '' : String(v))} placeholder={String(settings.marginPct)} />
              <NumField id="b-pack" label="Embalaje" suffix="US$" nullable value={opt(packTxt)} onChange={v => setPackTxt(v === null ? '' : String(v))} placeholder={String(settings.packaging)} />
              <NumField id="b-ship" label="Envío" suffix="US$" nullable value={opt(shipTxt)} onChange={v => setShipTxt(v === null ? '' : String(v))} placeholder={String(settings.shipping)} />
            </div>
          </section>
        </div>

        <aside className="a-bud-side">
          <section className="a-card a-res">
            <small className="a-res-k">Precio sugerido</small>
            <strong className="a-res-p">{missing ? 'US$ —' : `US$ ${Math.ceil(b.price).toLocaleString('es-AR')}`}</strong>
            <small className="a-res-e">{missing ? 'Todavía no hay datos de impresión' : `${fmtUsd(b.price)} exactos · en la web se muestra en pesos`}</small>
            {missing && <div className="a-res-warn">Falta {ml <= 0 ? 'la resina' : 'el alto del modelo'}: subí el STL o escribí los números de Lychee.</div>}
            <table className="a-res-t"><tbody>
              {b.lines.map(l => (
                <tr key={l.label}><td>{l.label}{l.note && <small>{l.note}</small>}</td><td>{fmtUsd(l.usd)}</td></tr>
              ))}
            </tbody></table>
            <div className="a-res-sum"><span>Tu costo (sin pintura)</span><b>{fmtUsd(b.ownCost)}</b></div>
            <div className="a-res-sum"><span>Tu ganancia</span><b>{fmtUsd(b.profit)}</b></div>
            <button type="button" className="a-btn-outline" onClick={copy}>{copied ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar detalle</>}</button>
          </section>
        </aside>
      </div>

      <h2 className="a-subtitle">Valores por defecto</h2>
      <p className="a-note">Se guardan y se usan en todos los presupuestos. Podés probar cambios y ver el resultado arriba antes de guardar.</p>

      <div className="a-folds">
        <Fold title="Impresión (Lychee)" sub={`capa normal ≈ ${fmtNum(layerSeconds(settings, 'normal'))} s`} open>
          <div className="a-form-grid a-g3">
            <NumField id="s-lh" label="Altura de capa" suffix="mm" value={settings.layerHeight} onChange={v => set('layerHeight', v && v > 0 ? v : DEFAULT_COSTS.layerHeight)} />
            <NumField id="s-exp" label="Exposición normal" suffix="s" value={settings.exposure} onChange={nf('exposure')} />
            <NumField id="s-lo" label="Apagado de luz" suffix="s" value={settings.lightOff} onChange={nf('lightOff')} />
            <NumField id="s-bl" label="Capas base" value={settings.baseLayers} onChange={nf('baseLayers')} />
            <NumField id="s-be" label="Exposición base" suffix="s" value={settings.baseExposure} onChange={nf('baseExposure')} />
            <NumField id="s-tl" label="Capas de transición" value={settings.transitionLayers} onChange={nf('transitionLayers')} />
            <NumField id="s-sx" label="Resina extra por soportes y base" suffix="%" value={settings.supportsExtraPct} onChange={nf('supportsExtraPct')} hint="Sobre el volumen del modelo. Ajustalo con figuras que ya imprimiste." />
            <NumField id="s-bh" label="Alto extra por soportes" suffix="mm" value={settings.baseHeightMm} onChange={nf('baseHeightMm')} />
            <NumField id="s-hm" label="Espesor de pared al ahuecar" suffix="mm" value={settings.hollowMm} onChange={nf('hollowMm')} hint="Thickness de Lychee." />
            <NumField id="s-hf" label="Ajuste del ahuecado" suffix="%" value={settings.hollowFitPct} onChange={nf('hollowFitPct')} hint="Subilo si Lychee gasta más resina que la estimada, bajalo si gasta menos." />
          </div>
          <div className="a-mvs">
            <SegRows id="s-ln" label="Capas normales · subida" list={settings.liftNormal} onChange={l => set('liftNormal', l)} />
            <SegRows id="s-rn" label="Capas normales · bajada" list={settings.retractNormal} onChange={l => set('retractNormal', l)} />
            <SegRows id="s-lb" label="Capas base · subida" list={settings.liftBase} onChange={l => set('liftBase', l)} />
            <SegRows id="s-rb" label="Capas base · bajada" list={settings.retractBase} onChange={l => set('retractBase', l)} />
          </div>
        </Fold>

        <Fold title="Resina y film" sub={`US$ ${fmtNum(settings.resinPerLiter, 2)} por litro`}>
          <div className="a-form-grid a-g3">
            <NumField id="s-rl" label="Precio de la resina" suffix="US$ / litro" value={settings.resinPerLiter} onChange={nf('resinPerLiter')} />
            <NumField id="s-fp" label="Precio del film ACF" suffix="US$ / hoja" value={settings.filmPrice} onChange={nf('filmPrice')} />
            <NumField id="s-fl" label="Vida útil del film" suffix="capas" value={settings.filmLifeLayers} onChange={nf('filmLifeLayers')} />
          </div>
        </Fold>

        <Fold title="Impresora" sub={`US$ ${fmtNum(ph.total, 2)} por hora`}>
          <div className="a-form-grid a-g3">
            <NumField id="s-pv" label="Valor de la impresora" suffix="US$" value={settings.printerValue} onChange={nf('printerValue')} />
            <NumField id="s-rm" label="Meses para recuperarla" value={settings.recoveryMonths} onChange={nf('recoveryMonths')} />
            <NumField id="s-hm" label="Horas de uso por mes" suffix="h" value={settings.hoursPerMonth} onChange={nf('hoursPerMonth')} />
            <NumField id="s-ah" label="Duración promedio de una impresión" suffix="h" value={settings.avgPrintHours} onChange={nf('avgPrintHours')} />
            <NumField id="s-sp" label="Pantalla UV" suffix="US$" value={settings.screenPrice} onChange={nf('screenPrice')} />
            <NumField id="s-sl" label="Vida útil de la pantalla" suffix="h" value={settings.screenLifeHours} onChange={nf('screenLifeHours')} />
            <NumField id="s-my" label="Mantenimiento anual" suffix="US$" value={settings.maintenanceYear} onChange={nf('maintenanceYear')} />
            <NumField id="s-kw" label="Consumo" suffix="kWh por hora" value={settings.printerKw} onChange={nf('printerKw')} />
            <NumField id="s-ek" label="Precio de la electricidad" suffix="US$ / kWh" value={settings.electricityKwh} onChange={nf('electricityKwh')} />
            <NumField id="s-pm" label="Costo por hora manual" suffix="US$ / h" nullable value={settings.printerHourManual} onChange={v => set('printerHourManual', v)} placeholder={fmtNum(ph.recovery + ph.screen + ph.maintenance + ph.power, 4)} hint="Dejalo vacío para usar el calculado." />
          </div>
        </Fold>

        <Fold title="Estación de lavado y curado" sub={`US$ ${fmtNum(st.total, 2)} por bandeja`}>
          <div className="a-form-grid a-g3">
            <NumField id="s-sv" label="Valor de la estación" suffix="US$" value={settings.stationValue} onChange={nf('stationValue')} />
            <NumField id="s-sm" label="Mantenimiento anual" suffix="US$" value={settings.stationMaintenanceYear} onChange={nf('stationMaintenanceYear')} />
            <NumField id="s-ww" label="Consumo del lavado" suffix="W" value={settings.washWatts} onChange={nf('washWatts')} />
            <NumField id="s-cw" label="Consumo del curado" suffix="W" value={settings.cureWatts} onChange={nf('cureWatts')} />
            <NumField id="s-wm" label="Tiempo de lavado" suffix="min" value={settings.washMin} onChange={nf('washMin')} />
            <NumField id="s-cm" label="Tiempo de curado" suffix="min" value={settings.cureMin} onChange={nf('cureMin')} />
          </div>
        </Fold>

        <Fold title="Consumibles (por bandeja)">
          <div className="a-form-grid a-g3">
            <NumField id="s-gl" label="Guantes" suffix="US$" value={settings.gloves} onChange={nf('gloves')} />
            <NumField id="s-wp" label="Toallas e insumos" suffix="US$" value={settings.wipes} onChange={nf('wipes')} />
            <NumField id="s-ot" label="Otros" suffix="US$" value={settings.otherPerTray} onChange={nf('otherPerTray')} />
            <NumField id="s-ip" label="Precio del IPA" suffix="US$ / litro" value={settings.ipaPerLiter} onChange={nf('ipaPerLiter')} />
            <NumField id="s-im" label="IPA por lavado" suffix="ml" value={settings.ipaMlPerWash} onChange={nf('ipaMlPerWash')} />
            <span />
            <NumField id="s-ep" label="Precio del etanol" suffix="US$ / litro" value={settings.ethanolPerLiter} onChange={nf('ethanolPerLiter')} />
            <NumField id="s-em" label="Etanol por lavado" suffix="ml" value={settings.ethanolMlPerWash} onChange={nf('ethanolMlPerWash')} />
          </div>
        </Fold>

        <Fold title="Mano de obra y pintura" sub={`pintura ${Math.round(settings.paintMinutes)} min por defecto`}>
          <div className="a-form-grid a-g3">
            <NumField id="s-lr" label="Tu hora de trabajo" suffix="US$ / h" value={settings.laborRate} onChange={nf('laborRate')} />
            <NumField id="s-lm" label="Tiempo por bandeja" suffix="min" value={settings.laborMinPerTray} onChange={nf('laborMinPerTray')} />
            <span />
            <NumField id="s-pr" label="Tu hora de pintura" suffix="US$ / h" value={settings.paintRate} onChange={nf('paintRate')} />
            <NumField id="s-pn" label="Tiempo de pintura habitual" suffix="min" value={settings.paintMinutes} onChange={nf('paintMinutes')} hint="Cada presupuesto puede cambiarlo." />
            <NumField id="s-pmt" label="Materiales de pintura" suffix="US$" value={settings.paintMaterials} onChange={nf('paintMaterials')} />
          </div>
        </Fold>

        <Fold title="Extras y márgenes">
          <div className="a-form-grid a-g3">
            <NumField id="s-pk" label="Embalaje" suffix="US$" value={settings.packaging} onChange={nf('packaging')} />
            <NumField id="s-sh" label="Envío" suffix="US$" value={settings.shipping} onChange={nf('shipping')} />
            <span />
            <NumField id="s-fp2" label="Fallas" suffix="%" value={settings.failurePct} onChange={nf('failurePct')} hint="Impresiones que se pierden." />
            <NumField id="s-ov" label="Imprevistos" suffix="%" value={settings.overheadPct} onChange={nf('overheadPct')} />
            <NumField id="s-mg" label="Margen de ganancia" suffix="%" value={settings.marginPct} onChange={nf('marginPct')} />
            <NumField id="s-cm2" label="Comisión por venta" suffix="%" value={settings.commissionPct} onChange={nf('commissionPct')} />
          </div>
        </Fold>
      </div>

      <div className={`a-savebar${dirty ? ' on' : ''}`} role="region" aria-label="Guardar valores por defecto">
        <span>{dirty ? 'Cambiaste valores por defecto. Todavía no están guardados.' : 'Valores por defecto al día.'}</span>
        <div>
          <button type="button" className="a-btn-outline a-btn-sm" onClick={discard} disabled={!dirty || busy}><RotateCcw size={15} /> Descartar</button>
          <button type="button" className="a-btn a-btn-sm" onClick={save} disabled={!dirty || busy || loadError}><Save size={15} /> {busy ? 'Guardando…' : 'Guardar valores'}</button>
        </div>
      </div>
    </>
  )
}
