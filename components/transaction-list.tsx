'use client'

import { ArrowRightLeft, CreditCard, Pencil, Receipt, Repeat, Trash2 } from '@/components/icons'
import CategoryIcon from '@/components/category-icon'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { formatBRL, parseLocalDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import type { TransactionDto } from '@/lib/types'

type Props = {
  transactions: TransactionDto[]
  selectedIds: Set<string>
  onToggleSelect: (id: string) => void
  onEdit: (transaction: TransactionDto) => void
  onDelete: (id: string) => void
}

function dayLabel(iso: string) {
  const d = parseLocalDate(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.round((today.getTime() - d.getTime()) / 86_400_000)
  const long = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const cap = long.charAt(0).toUpperCase() + long.slice(1)
  if (diff === 0) return { title: 'Hoje', sub: cap }
  if (diff === 1) return { title: 'Ontem', sub: cap }
  return { title: cap, sub: d.getFullYear() !== today.getFullYear() ? String(d.getFullYear()) : '' }
}

export default function TransactionList({ transactions, selectedIds, onToggleSelect, onEdit, onDelete }: Props) {
  if (transactions.length === 0) {
    return (
      <div className="surface">
        <EmptyState
          icon={<Receipt />}
          title="Nenhuma transação encontrada"
          description="Ajuste os filtros ou clique em “Nova transação” para registrar uma entrada ou saída."
        />
      </div>
    )
  }

  // Agrupa por dia, mantendo a ordem em que a lista chega (mais recentes primeiro).
  const groups: { date: string; items: TransactionDto[]; net: number }[] = []
  for (const t of transactions) {
    const key = t.date.slice(0, 10)
    let g = groups[groups.length - 1]
    if (!g || g.date !== key) {
      g = { date: key, items: [], net: 0 }
      groups.push(g)
    }
    g.items.push(t)
    if (!(t.transferGroupId && !t.categoryName)) {
      g.net += t.transactionType === 'INCOME' ? t.amount : -t.amount
    }
  }

  return (
    // overflow-clip (e não overflow-hidden): recorta os cantos sem virar o
    // contêiner de rolagem, senão o cabeçalho "sticky" de cada dia desloca.
    <div className="surface overflow-clip">
      {groups.map((g) => {
        const label = dayLabel(g.date)
        return (
          <section key={g.date} aria-label={label.title}>
            <header className="sticky top-14 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface-2/90 px-4 py-2 backdrop-blur sm:px-5">
              <p className="text-xs font-semibold text-foreground">
                {label.title}
                {label.sub && <span className="ml-2 font-normal text-muted">{label.sub}</span>}
              </p>
              <p
                className={cn(
                  'num text-xs font-semibold',
                  g.net > 0 ? 'text-emerald-600 dark:text-emerald-400' : g.net < 0 ? 'text-muted' : 'text-muted'
                )}
              >
                {g.net > 0 ? '+' : g.net < 0 ? '−' : ''} {formatBRL(Math.abs(g.net))}
              </p>
            </header>
            <ul className="divide-y divide-border">
              {g.items.map((t) => {
                const isIncome = t.transactionType === 'INCOME'
                const isTransfer = Boolean(t.transferGroupId && !t.categoryName)
                const selected = selectedIds.has(t.id)
                const color = t.categoryColor
                return (
                  <li
                    key={t.id}
                    className={cn(
                      'group flex items-center gap-3 px-4 py-3 transition sm:gap-4 sm:px-5',
                      selected ? 'bg-brand-50/60 dark:bg-brand-500/[0.07]' : 'hover:bg-surface-2/60'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => onToggleSelect(t.id)}
                      aria-label={`Selecionar ${t.description}`}
                      className="h-4 w-4 shrink-0 rounded border-border-strong accent-brand-600"
                    />
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        !color && (isTransfer ? 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400' : 'bg-surface-2 text-muted')
                      )}
                      style={color ? { backgroundColor: `${color}1f`, color } : undefined}
                    >
                      {isTransfer ? (
                        <ArrowRightLeft aria-hidden="true" className="h-[18px] w-[18px]" />
                      ) : (
                        <CategoryIcon icon={t.categoryIcon ?? undefined} className="h-[18px] w-[18px]" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{t.description}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <span className="truncate">{t.categoryName ?? (isTransfer ? 'Transferência' : 'Sem categoria')}</span>
                        {(t.creditCardName || t.accountName) && (
                          <>
                            <span aria-hidden="true" className="text-border-strong">•</span>
                            <span className="inline-flex items-center gap-1 truncate">
                              {t.creditCardName ? (
                                <CreditCard aria-hidden="true" className="h-3 w-3 shrink-0" />
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: t.accountColor }}
                                />
                              )}
                              {t.creditCardName ?? t.accountName}
                            </span>
                          </>
                        )}
                        {t.installmentGroupId && t.installmentCurrent && t.installmentTotal && (
                          <Badge tone="warning">
                            {t.installmentCurrent}/{t.installmentTotal}
                          </Badge>
                        )}
                        {t.recurringId && (
                          <Badge tone="info">
                            <Repeat aria-hidden="true" className="h-3 w-3" />
                            Recorrente
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                    <p
                      className={cn(
                        'num shrink-0 text-sm font-semibold',
                        isTransfer ? 'text-muted' : isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
                      )}
                    >
                      {isIncome ? '+' : '−'} {formatBRL(t.amount)}
                    </p>

                    <div className="-mr-1.5 flex shrink-0 gap-0.5 transition sm:mr-0 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                      {!isTransfer && (
                        <button
                          type="button"
                          onClick={() => onEdit(t)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground sm:h-8 sm:w-8"
                          aria-label={`Editar ${t.description}`}
                        >
                          <Pencil aria-hidden="true" className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDelete(t.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 sm:h-8 sm:w-8 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                        aria-label={`Excluir ${t.description}`}
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
