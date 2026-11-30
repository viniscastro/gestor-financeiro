'use client'

import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, ArrowUpRight } from '@/components/icons'
import { formatBRL } from '@/lib/format'

export type BalancePoint = { label: string; value: number }

type TooltipProps = {
  active?: boolean
  payload?: { value?: number; payload?: BalancePoint }[]
}

function HeroTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null
  const p = payload[0]
  return (
    <div className="rounded-lg border border-white/10 bg-zinc-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="text-white/60 capitalize">{p.payload?.label}</p>
      <p className="num font-semibold text-white">{formatBRL(Number(p.value ?? 0))}</p>
    </div>
  )
}

export default function BalanceHero({
  balance,
  previous,
  history,
  monthIncome,
  monthExpense,
}: {
  balance: number
  previous: number
  history: BalancePoint[]
  monthIncome: number
  monthExpense: number
}) {
  const gradientId = useId().replace(/:/g, '')
  const delta = balance - previous
  const deltaPct = previous !== 0 ? (delta / Math.abs(previous)) * 100 : null
  const up = delta >= 0
  const values = history.map((h) => h.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = (max - min) * 0.15 || Math.abs(max) * 0.1 || 100

  return (
    <section
      aria-label="Saldo total"
      className="relative isolate overflow-hidden rounded-2xl border border-zinc-800 bg-[#0f0e13] text-white shadow-[0_24px_48px_-24px_rgb(76_29_149/0.55)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_0%_0%,rgb(124_58_237/0.35),transparent_55%),radial-gradient(80%_60%_at_100%_100%,rgb(192_38_211/0.18),transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(rgb(255_255_255)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
      />

      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-white/60">Saldo total</p>
            <p className="num mt-1 text-3xl font-semibold tracking-tight sm:text-[40px] sm:leading-[1.1]">
              {formatBRL(balance)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold ${
                  up ? 'bg-emerald-400/15 text-emerald-300' : 'bg-rose-400/15 text-rose-300'
                }`}
              >
                {up ? (
                  <ArrowUpRight aria-hidden="true" weight="bold" className="h-3 w-3" />
                ) : (
                  <ArrowDownRight aria-hidden="true" weight="bold" className="h-3 w-3" />
                )}
                <span className="num">
                  {up ? '+' : '−'}
                  {formatBRL(Math.abs(delta))}
                  {deltaPct !== null && ` (${Math.abs(deltaPct).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%)`}
                </span>
              </span>
              <span className="text-white/50">desde o fim do mês passado</span>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-right">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-white/45">Entradas</dt>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-white/45">Saídas</dt>
            <dd className="num text-sm font-semibold text-emerald-300">{formatBRL(monthIncome)}</dd>
            <dd className="num text-sm font-semibold text-rose-300">{formatBRL(monthExpense)}</dd>
          </dl>
        </div>

        <div className="-mx-5 -mb-5 h-28 sm:-mx-6 sm:-mb-6 sm:h-32" role="img" aria-label="Evolução do saldo nos últimos 6 meses">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" hide />
              <YAxis hide domain={[min - pad, max + pad]} />
              <Tooltip content={<HeroTooltip />} cursor={{ stroke: 'rgb(255 255 255 / 0.25)', strokeDasharray: '3 3' }} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#c4b5fd"
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                dot={false}
                activeDot={{ r: 4, fill: '#fff', stroke: '#a78bfa', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}
