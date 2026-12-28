'use client'
import { createContext, useContext, ReactNode } from 'react'
import { SiteContent } from '@/lib/site'

const SiteContext = createContext<SiteContent | null>(null)

export function SiteProvider({ content, children }: { content: SiteContent; children: ReactNode }) {
  return <SiteContext.Provider value={content}>{children}</SiteContext.Provider>
}

export const useSite = () => {
  const ctx = useContext(SiteContext)
  if (!ctx) throw new Error('useSite must be used within SiteProvider')
  return ctx
}
