'use client'
import { useCallback } from 'react'
import VisorViewer from '@/components/VisorViewer'
import { frameName, type Visor } from '@/lib/visores'

export default function VisorPublic({ visor, base }: { visor: Visor; base: string }) {
  const frameUrl = useCallback((r: number, c: number) => `${base}${frameName(r, c)}`, [base])
  const hiFrameUrl = useCallback((r: number, c: number) => `${base}${frameName(r, c, true)}`, [base])
  return (
    <div className="vz-page" style={{ background: visor.bg }}>
      <div className="vz-bgp" />
      <header className="vz-head">
        <a className="vz-logo" href="https://www.chillalabs.com.ar" target="_blank" rel="noopener noreferrer">
          <img src="/brand/mascota-mark.png" alt="" />
          <span className="vz-wm"><span className="vz-wt"><b>Chilla</b><i>Labs</i></span><span className="vz-wg">FIGURAS EN RESINA</span></span>
        </a>
        <span className="vz-chip">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 3v6h-6" /></svg>
          {visor.name}
        </span>
      </header>
      <div className="vz-body"><VisorViewer frameUrl={frameUrl} hiFrameUrl={hiFrameUrl} rows={visor.rows} cols={visor.cols} w={visor.w} h={visor.h} bg={visor.bg} feather /></div>
      <div className="vz-foot"><em>CHILLALABS</em> · rueda o pellizco para acercar · doble toque para acercar o volver</div>
    </div>
  )
}
