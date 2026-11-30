'use client'

import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Flag,
  LoaderCircle,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  Wallet,
} from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { formatBRL } from '@/lib/format'
import type { AccountDto, SavingsGoalDto } from '@/lib/types'
import CurrencyInput from '@/components/currency-input'
import ConfirmDialog from '@/components/confirm-dialog'
import DatePicker from '@/components/date-picker'
import Select from '@/components/select'
import Modal from '@/components/modal'
import CategoryIcon from '@/components/category-icon'
import { CATEGORY_ICONS } from '@/lib/categories'

const GOAL_ICONS = CATEGORY_ICONS

export default function GoalsManager() {
  const [goals, setGoals] = useState<SavingsGoalDto[]>([])
  const [accounts, setAccounts] = useState<AccountDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<SavingsGoalDto | null>(null)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<string>(CATEGORY_ICONS[0])
  const [targetAmount, setTargetAmount] = useState('')
  const [currentAmount, setCurrentAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [autoEnabled, setAutoEnabled] = useState(false)
  const [autoAmount, setAutoAmount] = useState('')
  const [autoDay, setAutoDay] = useState('1')
  const [autoAccountId, setAutoAccountId] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [topupOpen, setTopupOpen] = useState(false)
  const [topupGoalId, setTopupGoalId] = useState('')
  const [topupAmount, setTopupAmount] = useState('')
  const [topupAccountId, setTopupAccountId] = useState('')
  const [topupLoading, setTopupLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<SavingsGoalDto | null>(null)

  async function reload() {
    try {
      const [gRes, aRes] = await Promise.all([
        fetch('/api/goals', { cache: 'no-store' }),
        fetch('/api/accounts', { cache: 'no-store' }),
      ])
      if (!gRes.ok || !aRes.ok) throw new Error('Erro ao carregar')
      setGoals((await gRes.json()) as SavingsGoalDto[])
      setAccounts((await aRes.json()) as AccountDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar as metas.')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const [gRes, aRes] = await Promise.all([
          fetch('/api/goals', { cache: 'no-store' }),
          fetch('/api/accounts', { cache: 'no-store' }),
        ])
        if (!gRes.ok || !aRes.ok) throw new Error('Erro ao carregar')
        const gData = (await gRes.json()) as SavingsGoalDto[]
        const aData = (await aRes.json()) as AccountDto[]
        if (!cancelled) {
          setGoals(gData)
          setAccounts(aData)
          setError('')
        }
      } catch {
        if (!cancelled) setError('Não foi possível carregar as metas.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => { cancelled = true }
  }, [])

  function openCreate() {
    setEditing(null)
    setName('')
    setIcon(CATEGORY_ICONS[0])
    setTargetAmount('')
    setCurrentAmount('')
    setAccountId('')
    setTargetDate('')
    setAutoEnabled(false)
    setAutoAmount('')
    setAutoDay('1')
    setAutoAccountId('')
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(goal: SavingsGoalDto) {
    setEditing(goal)
    setName(goal.name)
    setIcon(goal.icon ?? CATEGORY_ICONS[0])
    setTargetAmount(String(goal.targetAmount / 100))
    setCurrentAmount(String(goal.currentAmount / 100))
    setAccountId('')
    setTargetDate(goal.targetDate ?? '')
    setAutoEnabled(goal.autoContributeAmount != null && goal.autoContributeDayOfMonth != null && goal.autoContributeAccountId != null)
    setAutoAmount(goal.autoContributeAmount != null ? String(goal.autoContributeAmount / 100) : '')
    setAutoDay(goal.autoContributeDayOfMonth != null ? String(goal.autoContributeDayOfMonth) : '1')
    setAutoAccountId(goal.autoContributeAccountId ?? '')
    setFormError('')
    setModalOpen(true)
  }

  function openTopup(goalId?: string) {
    setTopupGoalId(goalId ?? (goals.find((g) => g.percent < 100)?.id ?? ''))
    setTopupAmount('')
    setTopupAccountId('')
    setTopupLoading(false)
    setTopupOpen(true)
  }

  async function handleTopup() {
    const goal = goals.find((g) => g.id === topupGoalId)
    if (!goal) return
    const add = Number(topupAmount)
    if (!add || add <= 0 || !topupAccountId) return
    setTopupLoading(true)
    try {
      const res = await fetch(`/api/goals/${goal.id}/topup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goalId: goal.id, amount: add, accountId: topupAccountId }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error ?? 'Erro ao adicionar saldo.')
        return
      }
      setTopupOpen(false)
      await reload()
      toast.success(`R$ ${add.toFixed(2)} adicionado à meta "${goal.name}"`)
    } finally {
      setTopupLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        name,
        icon,
        targetAmount: Number(targetAmount),
        currentAmount: Number(currentAmount || 0),
        accountId: accountId || null,
        targetDate: targetDate || null,
        autoContributeAmount: autoEnabled && autoAmount ? Number(autoAmount) : null,
        autoContributeDayOfMonth: autoEnabled && autoAmount ? Number(autoDay) : null,
        autoContributeAccountId: autoEnabled && autoAmount ? (autoAccountId || null) : null,
      }
      const res = await fetch(
        editing ? `/api/goals/${editing.id}` : '/api/goals',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFormError(data.error ?? 'Erro ao salvar a meta')
        return
      }
      setModalOpen(false)
      await reload()
    } finally {
      setSaving(false)
    }
  }

  async function undoCreate(goal: SavingsGoalDto) {
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: goal.name,
        targetAmount: goal.targetAmount / 100,
        currentAmount: goal.currentAmount / 100,
        targetDate: goal.targetDate,
        autoContributeAmount: goal.autoContributeAmount != null ? goal.autoContributeAmount / 100 : null,
        autoContributeDayOfMonth: goal.autoContributeDayOfMonth,
        autoContributeAccountId: goal.autoContributeAccountId,
      }),
    })
    if (res.ok) await reload()
  }

  async function handleDelete(goal: SavingsGoalDto) {
    setConfirmTarget(goal)
    setConfirmOpen(true)
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    const res = await fetch(`/api/goals/${confirmTarget.id}`, { method: 'DELETE' })
    setConfirmOpen(false)
    setConfirmTarget(null)
    if (!res.ok) {
      toast.error('Erro ao excluir a meta.')
      return
    }
    await reload()
    toast.success('Meta excluída', {
      duration: 10000,
      action: { label: 'Desfazer', onClick: () => undoCreate(confirmTarget!) },
    })
  }

  function formatDate(value: string): string {
    const [y, m, d] = value.split('-')
    if (!y || !m || !d) return value
    return `${d}/${m}/${y}`
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0)

  const goalOptions = goals
    .filter((g) => g.percent < 100)
    .map((g) => ({ value: g.id, label: g.name }))

  const accountOptions = accounts.map((a) => ({ value: a.id, label: a.name }))

  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0)
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">Metas de economia</h1>
          <p className="text-sm text-muted">
            Defina objetivos e acompanhe o progresso
          </p>
        </div>
        <div className="flex items-center gap-2">
          {goals.some((g) => g.percent < 100) && (
            <button
              type="button"
              onClick={() => openTopup()}
              className="flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground shadow-card transition hover:border-border-strong hover:bg-surface-2"
            >
              <Wallet aria-hidden="true" className="h-4 w-4" />
              Adicionar saldo
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Nova meta
          </button>
        </div>
      </div>

      <div className="surface flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
        <div>
          <p className="text-[13px] font-medium text-muted">Total guardado</p>
          <p className="num mt-1 text-3xl font-semibold tracking-tight text-foreground">{formatBRL(totalSaved)}</p>
        </div>
        {totalTarget > 0 && (
          <div className="min-w-56 flex-1">
            <div className="mb-1.5 flex justify-between text-xs text-muted">
              <span>
                de <span className="num font-medium text-foreground">{formatBRL(totalTarget)}</span> em objetivos
              </span>
              <span className="num font-semibold text-foreground">{overallPct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="surface flex items-center justify-center p-16">
          <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : goals.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-surface/50 px-6 py-12 text-center">
          <Flag aria-hidden="true" className="mb-1 h-12 w-12 rounded-xl border border-border bg-surface-2 p-3 text-muted" />
          <p className="mt-3 text-sm font-medium text-foreground">
            Nenhuma meta criada ainda. Ex.: viagem, reserva de emergência, entrada do
            carro...
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => {
            const done = goal.percent >= 100
            return (
              <div
                key={goal.id}
                className="group surface p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        done
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                          : 'bg-brand-50 text-brand-600 dark:bg-brand-500/12 dark:text-brand-300'
                      }`}
                    >
                      <CategoryIcon icon={goal.icon ?? CATEGORY_ICONS[0]} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {goal.name}
                      </p>
                      {done ? (
                        <Badge tone="success" dot>Concluída</Badge>
                      ) : goal.targetDate ? (
                        <p className="flex items-center gap-1 text-xs text-muted">
                          <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
                          até {formatDate(goal.targetDate)}
                        </p>
                      ) : (
                        <p className="text-xs text-muted">Sem prazo</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
                      aria-label="Editar"
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(goal)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      aria-label="Excluir"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-4">
                  <ProgressRing value={goal.percent} done={done} />
                  <div className="min-w-0">
                    <p className="num text-xl font-semibold tracking-tight text-foreground">
                      {formatBRL(goal.currentAmount)}
                    </p>
                    <p className="num text-xs text-muted">de {formatBRL(goal.targetAmount)}</p>
                    {!done && (
                      <p className="num mt-1 text-xs text-muted">
                        Faltam <span className="font-medium text-foreground">{formatBRL(Math.max(0, goal.targetAmount - goal.currentAmount))}</span>
                      </p>
                    )}
                  </div>
                </div>
                {goal.autoContributeAmount != null && goal.autoContributeDayOfMonth != null && (
                  <div className="mt-4 flex items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 py-1.5 text-xs text-muted">
                    <Repeat aria-hidden="true" className="h-3 w-3" />
                    <span>
                      Aporte automático: {formatBRL(goal.autoContributeAmount)} no dia {goal.autoContributeDayOfMonth}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {topupOpen && (
        <Modal
          open={topupOpen}
          onClose={() => setTopupOpen(false)}
          title="Adicionar saldo"
        >
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Meta <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <Select
                  value={topupGoalId}
                  onChange={setTopupGoalId}
                  options={goalOptions.length > 0 ? goalOptions : [{ value: '', label: 'Nenhuma meta disponível' }]}
                  placeholder="Selecione a meta"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Valor (R$) <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <CurrencyInput
                  value={topupAmount}
                  onChange={setTopupAmount}
                  autoFocus
                  placeholder="0,00"
                  required
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Descontar de <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <Select
                  value={topupAccountId}
                  onChange={setTopupAccountId}
                  options={accountOptions}
                  placeholder="Selecione a conta"
                  required
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTopupOpen(false)}
                  className="flex-1 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground shadow-card transition hover:border-border-strong hover:bg-surface-2"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleTopup}
                  disabled={topupLoading || !topupAmount || !topupGoalId || !topupAccountId}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {topupLoading && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
                  Guardar
                </button>
              </div>
            </div>
        </Modal>
      )}

      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Editar meta' : 'Nova meta'}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Nome <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="Ex: Viagem, Reserva de emergência..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={60}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Ícone
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {GOAL_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIcon(ic)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                        icon === ic
                          ? 'bg-brand-500 text-white ring-2 ring-brand-500'
                          : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                      aria-label={`Ícone: ${ic.replace(/-/g, ' ')}`}
                    >
                      <CategoryIcon icon={ic} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="target" className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Valor da meta (R$) <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                  </label>
                  <CurrencyInput
                    id="target"
                    value={targetAmount}
                    onChange={setTargetAmount}
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="targetDate" className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Data alvo
                  </label>
                  <DatePicker
                    value={targetDate}
                    onChange={setTargetDate}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="current" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Valor guardado (R$)
                </label>
                <CurrencyInput
                  id="current"
                  value={currentAmount}
                  onChange={setCurrentAmount}
                  className={inputClass}
                />
              </div>

              {Number(currentAmount) > 0 && (
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Descontar de
                  </label>
                  <Select
                    value={accountId}
                    onChange={setAccountId}
                    options={accountOptions}
                    placeholder="Selecione a conta"
                  />
                </div>
              )}

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Repeat aria-hidden="true" className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Aporte automático mensal
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoEnabled}
                    onClick={() => setAutoEnabled(!autoEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      autoEnabled ? 'bg-violet-600' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform ${
                        autoEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                {autoEnabled && (
                  <div className="mt-3 space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="autoAmount" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                          Valor (R$) <span className="text-rose-500">*</span>
                        </label>
                        <CurrencyInput
                          id="autoAmount"
                          value={autoAmount}
                          onChange={setAutoAmount}
                          required
                          placeholder="0,00"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="autoDay" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                          Dia do mês <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="autoDay"
                          type="number"
                          min={1}
                          max={31}
                          value={autoDay}
                          onChange={(e) => setAutoDay(e.target.value)}
                          required
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                        Descontar de <span className="text-rose-500">*</span>
                      </label>
                      <Select
                        value={autoAccountId}
                        onChange={setAutoAccountId}
                        options={accountOptions}
                        placeholder="Selecione a conta"
                        required
                      />
                    </div>
                  </div>
                )}
              </div>

              {formError && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
                {editing ? 'Salvar alterações' : 'Criar meta'}
              </button>
            </form>
        </Modal>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Excluir meta"
        message={`Tem certeza que deseja excluir a meta "${confirmTarget?.name ?? ''}"? Essa ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null) }}
      />
    </div>
  )
}

function ProgressRing({ value, done }: { value: number; done: boolean }) {
  const pct = Math.max(0, Math.min(100, value))
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-16 w-16 shrink-0" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progresso: ${pct}%`}>
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-surface-2" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className={done ? 'stroke-emerald-500' : 'stroke-brand-500'}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <span className="num absolute inset-0 flex items-center justify-center text-xs font-semibold text-foreground">
        {Math.round(value)}%
      </span>
    </div>
  )
}
