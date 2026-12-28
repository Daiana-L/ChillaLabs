import type { ReactNode } from 'react'

export type StateIllustrationVariant = 'search' | 'offline' | 'warning' | 'notfound' | 'success' | 'lock'

const DEEP = '#635081'
const MID = '#9880BB'

function Cube({ x, y, s = 16, tone = 'purple' }: { x: number; y: number; s?: number; tone?: 'purple' | 'mint' | 'orange' }) {
  const c = {
    purple: ['#B9A3DD', '#8F76B8', '#A58BCB'],
    mint: ['#A7E3C9', '#55BF93', '#7ED3AF'],
    orange: ['#FFD3A6', '#F2A663', '#F9BC85'],
  }[tone]
  const h = s / 2
  return (
    <g transform={`translate(${x} ${y})`}>
      <polygon points={`0,${-h} ${h},${-h / 2} 0,0 ${-h},${-h / 2}`} fill={c[0]} />
      <polygon points={`${-h},${-h / 2} 0,0 0,${h} ${-h},${h / 2}`} fill={c[2]} />
      <polygon points={`${h},${-h / 2} 0,0 0,${h} ${h},${h / 2}`} fill={c[1]} />
    </g>
  )
}

function Spark({ x, y, r = 6, color = MID }: { x: number; y: number; r?: number; color?: string }) {
  const k = r / 4
  return <path transform={`translate(${x} ${y})`} fill={color} d={`M0 ${-r} Q${k} ${-k} ${r} 0 Q${k} ${k} 0 ${r} Q${-k} ${k} ${-r} 0 Q${-k} ${-k} 0 ${-r}Z`} />
}

// Adorno propio de cada variante, en coordenadas del lienzo 280×220.
function Ornament({ variant }: { variant: StateIllustrationVariant }): ReactNode {
  switch (variant) {
    case 'search':
      return (
        <g>
          <circle cx="206" cy="92" r="24" fill="#fff" fillOpacity=".85" stroke={DEEP} strokeWidth="5" />
          <path d="M224 110 L240 128" stroke={DEEP} strokeWidth="8" strokeLinecap="round" />
          <text x="206" y="101" textAnchor="middle" fontSize="26" fontWeight="800" fill={MID} fontFamily="Nunito, sans-serif">?</text>
        </g>
      )
    case 'offline':
      return (
        <g transform="translate(176 58)">
          <path d="M20 44h46a15 15 0 0 0 1-30 20 20 0 0 0-38-4 17 17 0 0 0-9 34z" fill="#fff" stroke={DEEP} strokeWidth="4" strokeLinejoin="round" />
          <path d="M26 6l44 46" stroke={DEEP} strokeWidth="5" strokeLinecap="round" />
          <path d="M26 6l44 46" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" transform="translate(3 0)" />
        </g>
      )
    case 'warning':
      return (
        <g transform="translate(180 56)">
          <path d="M30 4 L58 54 H2 Z" fill="#FFC857" stroke={DEEP} strokeWidth="4" strokeLinejoin="round" />
          <path d="M30 20v18" stroke={DEEP} strokeWidth="5" strokeLinecap="round" />
          <circle cx="30" cy="46" r="3" fill={DEEP} />
        </g>
      )
    case 'notfound':
      return (
        <g>
          <rect x="176" y="62" width="70" height="40" rx="14" fill="#fff" stroke={DEEP} strokeWidth="4" />
          <text x="211" y="91" textAnchor="middle" fontSize="24" fontWeight="900" fill={DEEP} fontFamily="Nunito, sans-serif">404</text>
          <path d="M190 102 L186 114 L200 102Z" fill="#fff" stroke={DEEP} strokeWidth="4" strokeLinejoin="round" />
        </g>
      )
    case 'success':
      return (
        <g>
          <circle cx="212" cy="72" r="21" fill="#2A8A50" stroke="#fff" strokeWidth="4" />
          <path d="M202 72 l7 7 l13 -14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )
    case 'lock':
      return (
        <g transform="translate(182 62)">
          <path d="M14 26v-8a14 14 0 0 1 28 0v8" fill="none" stroke={DEEP} strokeWidth="5" strokeLinecap="round" />
          <rect x="6" y="26" width="44" height="34" rx="10" fill="#fff" stroke={DEEP} strokeWidth="4" />
          <circle cx="28" cy="42" r="4" fill={DEEP} />
          <path d="M28 44v7" stroke={DEEP} strokeWidth="4" strokeLinecap="round" />
        </g>
      )
  }
}

/**
 * Escena de estado (vacío / error / éxito): mascota sobre círculo pálido con cubos y
 * estrellas, más un adorno según la variante. Lienzo 280×220 (escala con `width`).
 */
export default function StateIllustration({ variant, width = 280, className }: { variant: StateIllustrationVariant; width?: number; className?: string }) {
  return (
    <div className={`p-scene${className ? ` ${className}` : ''}`} style={{ width, maxWidth: '100%' }} aria-hidden="true">
      <svg className="p-scene-svg" viewBox="0 0 280 220" width="100%" role="presentation">
        <circle cx="140" cy="118" r="92" fill="#fff" fillOpacity=".55" />
        <circle cx="140" cy="118" r="66" fill="#E9DAFB" />
        <ellipse cx="140" cy="206" rx="42" ry="6" fill={MID} fillOpacity=".35" />
        <Cube x={58} y={52} s={20} tone="purple" />
        <Cube x={72} y={150} s={12} tone="mint" />
        <Cube x={222} y={160} s={12} tone="orange" />
        <Spark x={100} y={30} r={7} />
        <Spark x={246} y={50} r={5} color="#C9B4E8" />
        <Spark x={236} y={118} r={5} color="#C9B4E8" />
        <Spark x={38} y={110} r={4} color="#C9B4E8" />
        <image href="/brand/mascota-mark.png" x="72" y="88" width="136" height="120" preserveAspectRatio="xMidYMax meet" />
        <Ornament variant={variant} />
      </svg>
    </div>
  )
}
