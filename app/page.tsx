'use client'
import { useSite } from '@/lib/SiteContext'
import SectionRenderer from '@/components/SectionRenderer'

export default function HomePage() {
  const { home } = useSite()
  return <>{home.map(s => <SectionRenderer key={s.id} section={s} />)}</>
}
