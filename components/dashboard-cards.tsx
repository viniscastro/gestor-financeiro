'use client'

import { useEffect, useState } from 'react'
import {
  TrendingUp,
  TrendingDown,
  Flag,
  Repeat,
  AlarmClock,
  ArrowUpDown,
  Target,
} from '@/components/icons'
import { useDashboardCards, type DashboardCardId } from '@/components/dashboard-card-editor'
import { cn } from '@/lib/cn'

export type StatTone = 'success' | 'danger' | 'brand' | 'warning' | 'info' | 'neutral'

const ICONS: Record<DashboardCardId, React.ElementType> = {
  entradas: TrendingUp,
  saidas: TrendingDown,
  guardado: Flag,
  recorrentes: Repeat,
  'proximo-vencimento': AlarmClock,
  fluxo: ArrowUpDown,
  orcamento: Target,
}

const TONES: Record<StatTone, string> = {
  success: 'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20',
  danger: 'bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/20',
  brand: 'bg-brand-50 text-brand-600 ring-brand-100 dark:bg-brand-500/12 dark:text-brand-300 dark:ring-brand-500/25',
  warning: 'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
  info: 'bg-sky-50 text-sky-600 ring-sky-100 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-500/20',
  neutral: 'bg-surface-2 text-muted ring-border',
}

export type StatCardData = {
  id: DashboardCardId
  label: string
  value: string
  tone: StatTone
  hint?: string
  valueTone?: 'default' | 'positive' | 'negative'
}

export function StatCard({ card }: { card: StatCardData }) {
  const Icon = ICONS[card.id]
  return (
    <div className="surface group flex flex-col p-4 transition hover:border-border-strong sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs leading-tight font-medium text-muted sm:text-[13px]">{card.label}</p>
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset sm:h-8 sm:w-8',
            TONES[card.tone]
          )}
        >
          <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p
        className={cn(
          'num mt-3 truncate text-xl font-semibold tracking-tight sm:text-2xl',
          card.valueTone === 'negative'
            ? 'text-rose-600 dark:text-rose-400'
            : card.valueTone === 'positive'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-foreground'
        )}
      >
        {card.value}
      </p>
      {card.hint && <p className="mt-1 truncate text-xs text-muted">{card.hint}</p>}
    </div>
  )
}

export default function DashboardCards({
  cards,
  initialCards,
}: {
  cards: StatCardData[]
  initialCards?: DashboardCardId[] | null
}) {
  const { isVisible } = useDashboardCards(initialCards)
  const [, forceUpdate] = useState(0)

  useEffect(() => {
    function onChange() {
      forceUpdate((n) => n + 1)
    }
    window.addEventListener('gf-cards-change', onChange)
    return () => window.removeEventListener('gf-cards-change', onChange)
  }, [])

  const visibleCards = cards.filter((c) => isVisible(c.id))
  if (visibleCards.length === 0) return null

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {visibleCards.map((card) => (
        <StatCard key={card.id} card={card} />
      ))}
    </div>
  )
}
