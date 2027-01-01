'use client'
import { useCallback } from 'react'
import VisorViewer from '@/components/VisorViewer'
import type { Visor } from '@/lib/visores'

export default function VisorPublic({ visor, base }: { visor: Visor; base: string }) {
  const frameUrl = useCallback((r: number, c: number) => `${base}e${r}_a${c}.jpg`, [base])
  return (
    <div className="vz-page" style={{ background: visor.bg }}>
      <div className="vz-head"><b>ChillaLabs</b><span>{visor.name}</span></div>
      <div className="vz-body"><VisorViewer frameUrl={frameUrl} rows={visor.rows} cols={visor.cols} w={visor.w} h={visor.h} bg={visor.bg} /></div>
      <div className="vz-foot">Arrastrá para girar · rueda o pellizco para acercar · doble toque para acercar o volver</div>
    </div>
  )
}
