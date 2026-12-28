'use client'
import Link from 'next/link'
import { ActionButton as Btn } from '@/lib/site'
import { waLink, WA_GENERAL_MESSAGE } from '@/lib/whatsapp'
import WhatsAppIcon from './WhatsAppIcon'

const STYLE: Record<Btn['style'], string> = {
  primary: 's-btn-primary', outline: 's-btn-outline', whatsapp: 's-btn-wa', light: 's-btn-light',
}

export default function ActionButton({ button, large = false }: { button: Btn; large?: boolean }) {
  const cls = `s-btn ${STYLE[button.style] || 's-btn-primary'}${large ? ' s-btn-lg' : ''}`
  if (button.kind === 'whatsapp') {
    return (
      <a className={cls} href={waLink(button.message?.trim() || WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer">
        <WhatsAppIcon size={large ? 20 : 16} /> {button.label}
      </a>
    )
  }
  const href = button.href || '/'
  if (/^https?:\/\//.test(href)) {
    return <a className={cls} href={href} target="_blank" rel="noopener noreferrer">{button.label}</a>
  }
  return <Link className={cls} href={href}>{button.label}</Link>
}
