'use client'

import { useEffect, useState } from 'react'
import { LoaderCircle, Pencil, Plus, Target, Trash2 } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import CategoryIcon from '@/components/category-icon'
import ConfirmDialog from '@/components/confirm-dialog'
import CurrencyInput from '@/components/currency-input'
import Select from '@/components/select'
import Modal from '@/components/modal'
import { toast } from 'sonner'
import { formatBRL } from '@/lib/format'
import { flattenCategories } from '@/lib/category'
import type { BudgetDto, CategoryDto } from '@/lib/types'

export default function BudgetsManager() {
  const [budgets, setBudgets] = useState<BudgetDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetDto | null>(null)
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<BudgetDto | null>(null)

  async function reload() {
    try {
      const [bRes, cRes] = await Promise.all([
        fetch('/api/budgets', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
      ])
      if (!bRes.ok || !cRes.ok) throw new Error('Erro ao carregar')
      setBudgets((await bRes.json()) as BudgetDto[])
      setCategories((await cRes.json()) as CategoryDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar os orçamentos.')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const [bRes, cRes] = await Promise.all([
          fetch('/api/budgets', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
        ])
        if (!bRes.ok || !cRes.ok) throw new Error('Erro ao carregar')
        const data = (await bRes.json()) as BudgetDto[]
        if (!cancelled) {
          setBudgets(data)
          setCategories((await cRes.json()) as CategoryDto[])
          setError('')
        }
      } catch {
        if (!cancelled) setError('Não foi possível carregar os orçamentos.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [])

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE')
  const budgetedIds = new Set(budgets.map((b) => b.categoryId))
  const available = expenseCategories.filter((c) => !budgetedIds.has(c.id) && c.children.length === 0)

  function openCreate() {
    setEditing(null)
    setCategoryId('')
    setAmount('')
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(budget: BudgetDto) {
    setEditing(budget)
    setCategoryId(budget.categoryId)
    setAmount((budget.amountCents / 100).toFixed(2))
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = { categoryId, amount: Number(amount) }
      const res = await fetch(
        editing ? `/api/budgets/${editing.id}` : '/api/budgets',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFormError(data.error ?? 'Erro ao salvar o orçamento')
        return
      }
      setModalOpen(false)
      await reload()
    } finally {
      setSaving(false)
    }
  }

  async function undoCreate(budget: BudgetDto) {
    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categoryId: budget.categoryId, amountCents: budget.amountCents / 100 }),
    })
    if (res.ok) await reload()
  }

  async function handleDelete(id: string) {
    const budget = budgets.find((b) => b.id === id)
    if (!budget) return
    setConfirmTarget(budget)
    setConfirmOpen(true)
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    const res = await fetch(`/api/budgets/${confirmTarget.id}`, { method: 'DELETE' })
    setConfirmOpen(false)
    setConfirmTarget(null)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error ?? 'Erro ao excluir o orçamento.')
      return
    }
    toast.success('Orçamento excluído', {
      action: {
        label: 'Desfazer',
        onClick: () => undoCreate(confirmTarget!),
      },
    })
    await reload()
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">Orçamentos</h1>
          <p className="text-sm text-muted">
            Defina limites mensais por categoria
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={available.length === 0}
          className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Novo orçamento
        </button>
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
      ) : budgets.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-surface/50 px-6 py-12 text-center">
          <Target aria-hidden="true" className="mb-1 h-12 w-12 rounded-xl border border-border bg-surface-2 p-3 text-muted" />
          <p className="mt-3 text-sm font-medium text-foreground">
            Nenhum orçamento definido. Crie um para começar a acompanhar seus gastos.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {budgets.map((budget) => {
            const pct =
              budget.amountCents > 0
                ? Math.min(100, (budget.spent / budget.amountCents) * 100)
                : 0
            const over = budget.spent > budget.amountCents
            const warn = !over && pct >= 80
            const left = budget.amountCents - budget.spent
            const color = budget.categoryColor
            return (
              <li key={budget.id} className="group surface flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${color}1f`, color }}
                    >
                      <CategoryIcon
                        icon={categories.find((c) => c.id === budget.categoryId)?.icon}
                        className="h-5 w-5"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{budget.categoryName}</p>
                      <p className="num text-xs text-muted">Limite de {formatBRL(budget.amountCents)}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {over ? (
                      <Badge tone="danger" dot>Estourado</Badge>
                    ) : warn ? (
                      <Badge tone="warning" dot>Atenção</Badge>
                    ) : (
                      <Badge tone="success" dot>No limite</Badge>
                    )}
                    <div className="flex gap-0.5">
                      <button
                        type="button"
                        onClick={() => openEdit(budget)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
                        aria-label={`Editar orçamento de ${budget.categoryName}`}
                      >
                        <Pencil aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(budget.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                        aria-label={`Excluir orçamento de ${budget.categoryName}`}
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between gap-3">
                  <p className="num text-2xl font-semibold tracking-tight text-foreground">
                    {formatBRL(budget.spent)}
                  </p>
                  <p className="num pb-1 text-sm font-semibold text-muted">
                    {Math.round((budget.spent / Math.max(1, budget.amountCents)) * 100)}%
                  </p>
                </div>

                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-2"
                  role="progressbar"
                  aria-valuenow={Math.round(pct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progresso: ${Math.round(pct)}%${over ? ' — orçamento excedido' : ''}`}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      over ? 'bg-rose-500' : warn ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p
                  className={`num mt-2 text-xs ${
                    over ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted'
                  }`}
                >
                  {over
                    ? `Excedeu em ${formatBRL(-left)}`
                    : `Restam ${formatBRL(left)} este mês`}
                </p>
              </li>
            )
          })}
        </ul>
      )}

      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Editar orçamento' : 'Novo orçamento'}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="category" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Categoria <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <Select
                  value={categoryId}
                  onChange={setCategoryId}
                  options={
                    editing
                      ? [{ value: editing.categoryId, label: editing.categoryName }]
                      : flattenCategories(available)
                  }
                  placeholder="Selecione..."
                  id="category"
                  required
                  disabled={Boolean(editing)}
                />
              </div>
              <div>
                <label htmlFor="amount" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Limite mensal (R$) <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <CurrencyInput
                  id="amount"
                  placeholder="0,00"
                  value={amount}
                  onChange={setAmount}
                  required
                  className={inputClass}
                />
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
                {editing ? 'Salvar alterações' : 'Criar orçamento'}
              </button>
            </form>
        </Modal>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Excluir orçamento"
        message={`Tem certeza que deseja excluir o orçamento da categoria "${confirmTarget?.categoryName ?? ''}"? Essa ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null) }}
      />
    </div>
  )
}
