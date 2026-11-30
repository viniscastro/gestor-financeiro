'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatBRL } from '@/lib/format'
import { Card, CardHeader } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { BarChart3 } from '@/components/icons'

export type MonthlyPoint = {
  label: string
  income: number
  expense: number
}

type TooltipEntry = {
  dataKey?: string | number
  name?: string | number
  value?: string | number
  color?: string
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-40 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="mb-1.5 font-semibold capitalize text-foreground">{label}</p>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}
          </span>
          <span className="num font-semibold text-foreground">{formatBRL(Number(entry.value))}</span>
        </div>
      ))}
    </div>
  )
}

function compactBRL(cents: number) {
  const v = cents / 100
  if (Math.abs(v) >= 1000) return `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
}

export default function MonthlyTrendChart({ data, className }: { data: MonthlyPoint[]; className?: string }) {
  const hasData = data.some((m) => m.income > 0 || m.expense > 0)

  const legend = (
    <div className="flex items-center gap-3 text-xs text-muted">
      <span className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-[var(--chart-income)]" />
        Entradas
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-[var(--chart-expense)]" />
        Saídas
      </span>
    </div>
  )

  return (
    <Card className={className}>
      <CardHeader title="Tendência mensal" description="Entradas e saídas nos últimos 6 meses" action={hasData ? legend : undefined} />
      {!hasData ? (
        <EmptyState
          icon={<BarChart3 />}
          title="Sem movimentações ainda"
          description="Adicione transações para acompanhar a tendência."
        />
      ) : (
        <div
          className="h-60 px-2 pb-3 pt-4 sm:h-72"
          role="img"
          aria-label="Gráfico de barras comparando entradas e saídas nos últimos meses"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={6} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="label"
                stroke="var(--chart-axis)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(v: string) => v.replace('.', '')}
              />
              <YAxis
                width={56}
                stroke="var(--chart-axis)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={compactBRL}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--chart-grid)', opacity: 0.6, radius: 6 }} />
              <Bar dataKey="income" name="Entradas" fill="var(--chart-income)" radius={[6, 6, 2, 2]} maxBarSize={28} />
              <Bar dataKey="expense" name="Saídas" fill="var(--chart-expense)" radius={[6, 6, 2, 2]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  )
}
