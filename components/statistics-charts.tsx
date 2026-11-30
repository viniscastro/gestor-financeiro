'use client'

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Download, PieChart as PieChartIcon } from '@/components/icons'
import MonthlyTrendChart from '@/components/monthly-trend-chart'
import { Card, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { formatBRL } from '@/lib/format'
import { exportStatsToExcel } from '@/lib/excel'

export type MonthlyPoint = {
  label: string
  income: number
  expense: number
}

export type CategoryPoint = {
  category: string
  label: string
  color: string
  amount: number
}

type Props = {
  monthly: MonthlyPoint[]
  byCategory: CategoryPoint[]
  totalExpense: number
}

type TooltipEntry = {
  name?: string | number
  value?: string | number
  payload?: { color?: string }
}

function PieTooltip({ active, payload }: { active?: boolean; payload?: TooltipEntry[] }) {
  if (!active || !payload?.length) return null
  const entry = payload[0]
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="flex items-center gap-1.5 text-muted">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.payload?.color }} />
        {entry.name}
      </p>
      <p className="num font-semibold text-foreground">{formatBRL(Number(entry.value))}</p>
    </div>
  )
}

// Botão de exportação, usado no cabeçalho da página de estatísticas.
export function StatsExportButton({ monthly, byCategory, totalExpense }: Props) {
  const disabled = !monthly.some((m) => m.income > 0 || m.expense > 0) && byCategory.length === 0
  return (
    <Button
      variant="secondary"
      disabled={disabled}
      onClick={() => exportStatsToExcel(monthly, byCategory, totalExpense)}
    >
      <Download aria-hidden="true" className="h-4 w-4" />
      Exportar Excel
    </Button>
  )
}

export default function StatisticsCharts({ monthly, byCategory, totalExpense }: Props) {
  const hasCategories = byCategory.length > 0
  const totalIncome = monthly.reduce((s, m) => s + m.income, 0)
  const totalOut = monthly.reduce((s, m) => s + m.expense, 0)
  const months = Math.max(1, monthly.length)
  const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalOut) / totalIncome) * 100) : null

  const kpis = [
    { label: 'Entradas (6 meses)', value: formatBRL(totalIncome), tone: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Saídas (6 meses)', value: formatBRL(totalOut), tone: 'text-foreground' },
    { label: 'Média de saídas/mês', value: formatBRL(Math.round(totalOut / months)), tone: 'text-foreground' },
    {
      label: 'Taxa de poupança',
      value: savingsRate === null ? '—' : `${savingsRate}%`,
      tone:
        savingsRate === null
          ? 'text-muted'
          : savingsRate >= 0
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-rose-600 dark:text-rose-400',
    },
  ]

  return (
    <div className="space-y-4">
      {/* gap-px sobre fundo de borda desenha as divisórias da grade */}
      <div className="surface grid grid-cols-2 gap-px overflow-clip bg-border lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-surface p-4 sm:p-5">
            <p className="text-xs font-medium text-muted">{k.label}</p>
            <p className={`num mt-1 truncate text-lg font-semibold tracking-tight sm:text-xl ${k.tone}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <MonthlyTrendChart data={monthly} className="xl:col-span-3 xl:self-start" />

        <Card className="xl:col-span-2">
          <CardHeader
            title="Gastos por categoria"
            description={totalExpense > 0 ? 'Distribuição das saídas no período' : 'Distribuição das suas saídas'}
          />
          {hasCategories ? (
            <div className="p-5 pt-2">
              <div className="relative mx-auto h-56 w-56" role="img" aria-label="Gráfico de rosca com a distribuição de gastos por categoria">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byCategory}
                      dataKey="amount"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={72}
                      outerRadius={100}
                      paddingAngle={2}
                      cornerRadius={4}
                      stroke="none"
                    >
                      {byCategory.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-muted">Total</span>
                  <span className="num text-lg font-semibold tracking-tight text-foreground">{formatBRL(totalExpense)}</span>
                </div>
              </div>
              <ul className="mt-5 space-y-3">
                {byCategory.map((c) => {
                  const pct = totalExpense > 0 ? (c.amount / totalExpense) * 100 : 0
                  return (
                    <li key={c.category}>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="min-w-0 flex-1 truncate text-foreground">{c.label}</span>
                        <span className="num w-10 text-right text-xs text-muted">{pct.toFixed(0)}%</span>
                        <span className="num w-28 text-right font-semibold text-foreground">{formatBRL(c.amount)}</span>
                      </div>
                      <div className="ml-[18px] mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: c.color }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : (
            <EmptyState
              icon={<PieChartIcon />}
              title="Sem saídas no período"
              description="Adicione saídas para ver os gastos por categoria."
            />
          )}
        </Card>
      </div>
    </div>
  )
}
