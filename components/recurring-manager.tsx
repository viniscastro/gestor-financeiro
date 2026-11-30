'use client'

import { useEffect, useRef, useState } from 'react'
import {
  GripVertical,
  LoaderCircle,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  TrendingDown,
  TrendingUp,
} from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import ConfirmDialog from '@/components/confirm-dialog'
import CurrencyInput from '@/components/currency-input'
import Select from '@/components/select'
import Modal from '@/components/modal'
import type { TransactionType } from '@/lib/types'
import { formatBRL, formatDateLong } from '@/lib/format'
import type { AccountDto, CategoryDto, CreditCardDto, RecurringRuleDto } from '@/lib/types'

export default function RecurringManager() {
  const [rules, setRules] = useState<RecurringRuleDto[]>([])
  const [accounts, setAccounts] = useState<AccountDto[]>([])
  const [cards, setCards] = useState<CreditCardDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringRuleDto | null>(null)
  const [description, setDescription] = useState('')
  const [type, setType] = useState<TransactionType>('INCOME')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [cardId, setCardId] = useState('')
  const [paySource, setPaySource] = useState<'ACCOUNT' | 'CARD'>('ACCOUNT')
  const [categoryId, setCategoryId] = useState('')
  const [dayOfMonth, setDayOfMonth] = useState('1')
  const [notifyDaysBefore, setNotifyDaysBefore] = useState('3')
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<RecurringRuleDto | null>(null)
  const dragItem = useRef<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [touchDragging, setTouchDragging] = useState(false)
  const touchCurrentIndex = useRef<number | null>(null)

  useEffect(() => {
    function onStart(e: TouchEvent) {
      const grip = (e.target as HTMLElement).closest('[data-touch-grip]')
      if (!grip) return
      e.preventDefault()
      const li = grip.closest('li[data-drag-index]')
      if (!li) return
      const idx = Number(li.getAttribute('data-drag-index'))
      if (isNaN(idx)) return
      touchCurrentIndex.current = idx
      dragItem.current = idx
      setTouchDragging(true)
    }
    document.addEventListener('touchstart', onStart, { passive: false })
    return () => document.removeEventListener('touchstart', onStart)
  }, [])

  useEffect(() => {
    if (!touchDragging) return

    function onMove(e: TouchEvent) {
      if (touchCurrentIndex.current === null) return
      e.preventDefault()
      const touch = e.touches[0]
      const el = document.elementFromPoint(touch.clientX, touch.clientY)
      const li = el?.closest('li[data-drag-index]') as HTMLElement | null
      if (li) {
        const idx = Number(li.getAttribute('data-drag-index'))
        if (!isNaN(idx)) setDragOverIndex(idx)
      }
    }

    function onEnd() {
      if (dragItem.current !== null && dragOverIndex !== null && dragItem.current !== dragOverIndex) {
        const updated = [...rules]
        const [moved] = updated.splice(dragItem.current, 1)
        updated.splice(dragOverIndex, 0, moved)
        setRules(updated)
        const ids = updated.map((r) => r.id)
        fetch('/api/recurring', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids }),
        })
      }
      setDragOverIndex(null)
      dragItem.current = null
      touchCurrentIndex.current = null
      setTouchDragging(false)
    }

    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('touchend', onEnd)
    document.addEventListener('touchcancel', onEnd)
    return () => {
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [touchDragging, dragOverIndex, rules])

  async function reload() {
    try {
      const [rRes, aRes, cRes, cdRes] = await Promise.all([
        fetch('/api/recurring', { cache: 'no-store' }),
        fetch('/api/accounts', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
        fetch('/api/cards', { cache: 'no-store' }),
      ])
      if (!rRes.ok || !aRes.ok || !cRes.ok || !cdRes.ok) throw new Error('Erro ao carregar')
      setRules((await rRes.json()) as RecurringRuleDto[])
      setAccounts((await aRes.json()) as AccountDto[])
      setCategories((await cRes.json()) as CategoryDto[])
      setCards((await cdRes.json()) as CreditCardDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar as contas recorrentes.')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const [rRes, aRes, cRes, cdRes] = await Promise.all([
          fetch('/api/recurring', { cache: 'no-store' }),
          fetch('/api/accounts', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
          fetch('/api/cards', { cache: 'no-store' }),
        ])
        if (!rRes.ok || !aRes.ok || !cRes.ok || !cdRes.ok) throw new Error('Erro ao carregar')
        const data = (await rRes.json()) as RecurringRuleDto[]
        if (!cancelled) {
          setRules(data)
          setAccounts((await aRes.json()) as AccountDto[])
          setCategories((await cRes.json()) as CategoryDto[])
          setCards((await cdRes.json()) as CreditCardDto[])
          setError('')
        }
      } catch {
        if (!cancelled) setError('Não foi possível carregar as contas recorrentes.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [])

  function openCreate() {
    setEditing(null)
    setDescription('')
    setType('INCOME')
    setAmount('')
    setAccountId(accounts[0]?.id ?? '')
    setCardId('')
    setPaySource('ACCOUNT')
    setCategoryId('')
    setDayOfMonth('1')
    setNotifyDaysBefore('3')
    setActive(true)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(rule: RecurringRuleDto) {
    setEditing(rule)
    setDescription(rule.description)
    setType(rule.type ?? 'INCOME')
    setAmount((rule.amountCents / 100).toFixed(2))
    setAccountId(rule.accountId ?? '')
    setCardId(rule.creditCardId ?? '')
    setPaySource(rule.creditCardId ? 'CARD' : 'ACCOUNT')
    setCategoryId(rule.categoryId ?? '')
    setDayOfMonth(String(rule.dayOfMonth))
    setNotifyDaysBefore(String(rule.notifyDaysBefore))
    setActive(rule.active)
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        kind: 'TRANSACTION',
        description,
        type,
        amount: Number(amount),
        accountId: paySource === 'CARD' ? null : accountId,
        creditCardId: paySource === 'CARD' ? cardId : null,
        categoryId: categoryId || null,
        dayOfMonth: Number(dayOfMonth),
        notifyDaysBefore: Number(notifyDaysBefore),
      }
      const res = await fetch(
        editing ? `/api/recurring/${editing.id}` : '/api/recurring',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFormError(data.error ?? 'Erro ao salvar a recorrência')
        return
      }
      setModalOpen(false)
      await reload()
    } finally {
      setSaving(false)
    }
  }

  async function undoCreate(rule: RecurringRuleDto) {
    const payload = {
      kind: 'TRANSACTION',
      description: rule.description,
      type: rule.type,
      amount: rule.amountCents / 100,
      accountId: rule.accountId,
      creditCardId: rule.creditCardId,
      categoryId: rule.categoryId,
      dayOfMonth: rule.dayOfMonth,
      notifyDaysBefore: rule.notifyDaysBefore,
    }
    const res = await fetch('/api/recurring', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) await reload()
  }

  async function handleDelete(id: string) {
    const rule = rules.find((r) => r.id === id)
    if (!rule) return
    setConfirmTarget(rule)
    setConfirmOpen(true)
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    const res = await fetch(`/api/recurring/${confirmTarget.id}`, { method: 'DELETE' })
    setConfirmOpen(false)
    setConfirmTarget(null)
    if (!res.ok) {
      toast.error('Erro ao excluir a recorrência.')
      return
    }
    await reload()
    toast.success('Recorrência excluída', {
      action: {
        label: 'Desfazer',
        onClick: () => undoCreate(confirmTarget!),
      },
    })
  }

  async function toggleActive(rule: RecurringRuleDto) {
    const payload = {
      kind: 'TRANSACTION',
      description: rule.description,
      type: rule.type,
      amount: rule.amountCents / 100,
      accountId: rule.accountId,
      creditCardId: rule.creditCardId,
      categoryId: rule.categoryId,
      dayOfMonth: rule.dayOfMonth,
      notifyDaysBefore: rule.notifyDaysBefore,
      active: !rule.active,
    }
    const res = await fetch(`/api/recurring/${rule.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      setError('Erro ao atualizar a recorrência.')
      return
    }
    await reload()
  }

  const availableCategories = categories.filter((c) => c.type === type)

  function switchType(next: TransactionType) {
    setType(next)
    const available = categories.filter((c) => c.type === next)
    if (!available.some((c) => c.id === categoryId)) setCategoryId('')
  }

  function handleDragStart(index: number) {
    dragItem.current = index
  }

  function handleDragEnter(index: number) {
    setDragOverIndex(index)
  }

  function handleDragEnd() {
    if (dragItem.current === null || dragOverIndex === null) {
      setDragOverIndex(null)
      dragItem.current = null
      return
    }
    if (dragItem.current === dragOverIndex) {
      setDragOverIndex(null)
      dragItem.current = null
      return
    }

    const updated = [...rules]
    const [moved] = updated.splice(dragItem.current, 1)
    updated.splice(dragOverIndex, 0, moved)
    setRules(updated)

    const ids = updated.map((r) => r.id)
    fetch('/api/recurring', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    })

    setDragOverIndex(null)
    dragItem.current = null
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
            Contas recorrentes
          </h1>
          <p className="text-sm text-muted">
            Transações automáticas todo mês + lembretes por e-mail
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Nova recorrência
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
      ) : rules.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-surface/50 px-6 py-12 text-center">
          <Repeat aria-hidden="true" className="mb-1 h-12 w-12 rounded-xl border border-border bg-surface-2 p-3 text-muted" />
          <p className="mt-3 text-sm font-medium text-foreground">
            Nenhuma recorrência criada. Adicione contas como aluguel, assinaturas,
            salário ou aportes mensais.
          </p>
        </div>
      ) : (
        <div className="surface overflow-clip">
          <ul className="divide-y divide-border">
            {rules.map((rule, index) => {
              const isIncome = rule.type === 'INCOME'
              const color = rule.categoryColor
              return (
                <li
                  key={rule.id}
                  data-drag-index={index}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragEnter={() => handleDragEnter(index)}
                  onDragEnd={handleDragEnd}
                  onDragOver={handleDragOver}
                  className={`group flex items-center gap-3 px-3 py-3 transition hover:bg-surface-2/50 sm:px-4 ${
                    dragOverIndex === index ? 'border-t-2 border-t-brand-500' : ''
                  }`}
                >
                  <div
                    data-touch-grip
                    className="flex h-10 w-5 shrink-0 touch-none cursor-grab items-center justify-center text-slate-300 transition hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"
                    title="Arrastar para reordenar"
                  >
                    <GripVertical aria-hidden="true" className="h-5 w-5" />
                  </div>

                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                      rule.active ? '' : 'grayscale'
                    } ${
                      color
                        ? ''
                        : isIncome
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                    }`}
                    style={color ? { backgroundColor: `${color}1f`, color } : undefined}
                  >
                    {isIncome ? (
                      <TrendingUp aria-hidden="true" className="h-[18px] w-[18px]" />
                    ) : (
                      <TrendingDown aria-hidden="true" className="h-[18px] w-[18px]" />
                    )}
                  </span>

                  <div className={`min-w-0 flex-1 ${rule.active ? '' : 'opacity-60'}`}>
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-foreground">{rule.description}</p>
                      {!rule.active && <Badge tone="neutral">Pausada</Badge>}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                      <span>Todo dia {rule.dayOfMonth}</span>
                      <span aria-hidden="true">•</span>
                      <span className="truncate">
                        {rule.type === 'EXPENSE' && rule.creditCardId
                          ? rule.creditCardName || 'Cartão'
                          : rule.accountName}
                      </span>
                      {rule.categoryName && (
                        <>
                          <span aria-hidden="true">•</span>
                          <span className="truncate">{rule.categoryName}</span>
                        </>
                      )}
                      <span aria-hidden="true" className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline">
                        Próximo em {formatDateLong(new Date(rule.nextDate + 'T12:00:00'))}
                      </span>
                    </div>
                  </div>

                  <p
                    className={`num shrink-0 text-sm font-semibold ${
                      rule.active ? '' : 'opacity-60'
                    } ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}`}
                  >
                    {isIncome ? '+' : '−'} {formatBRL(rule.amountCents)}
                  </p>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.active}
                    onClick={() => toggleActive(rule)}
                    className={`relative h-6 w-10 shrink-0 rounded-full transition ${
                      rule.active ? 'bg-brand-600 dark:bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    aria-label={`${rule.active ? 'Pausar' : 'Ativar'} ${rule.description}`}
                    title={rule.active ? 'Ativa: clique para pausar' : 'Pausada: clique para ativar'}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                        rule.active ? 'left-[18px]' : 'left-0.5'
                      }`}
                    />
                  </button>

                  <div className="flex shrink-0 gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(rule)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
                      aria-label={`Editar ${rule.description}`}
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rule.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      aria-label={`Excluir ${rule.description}`}
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Editar recorrência' : 'Nova recorrência'}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-2 p-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={type === 'INCOME'}
                  onClick={() => switchType('INCOME')}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                    type === 'INCOME'
                      ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  <TrendingUp aria-hidden="true" className="h-4 w-4" />
                  Entrada
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={type === 'EXPENSE'}
                  onClick={() => switchType('EXPENSE')}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                    type === 'EXPENSE'
                      ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  <TrendingDown aria-hidden="true" className="h-4 w-4" />
                  Saída
                </button>
              </div>

              <div>
                <label htmlFor="description" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Descrição <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <input
                  id="description"
                  type="text"
                  placeholder="Ex: Aluguel, Netflix..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  maxLength={100}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="category" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Categoria
                </label>
                <Select
                  id="category"
                  value={categoryId}
                  onChange={setCategoryId}
                  placeholder="Selecione..."
                  options={[
                    { value: '', label: 'Sem categoria' },
                    ...availableCategories.map((c) => ({
                      value: c.id,
                      label: c.name,
                    })),
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="amount" className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Valor (R$) <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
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
                <div>
                  <label htmlFor="day" className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Dia do mês <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                  </label>
                  <input
                    id="day"
                    type="number"
                    min="1"
                    max="31"
                    value={dayOfMonth}
                    onChange={(e) => setDayOfMonth(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              {type === 'EXPENSE' && cards.length > 0 ? (
                <>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                      Pagamento
                    </label>
                    <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-2 p-1">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paySource === 'ACCOUNT'}
                        onClick={() => setPaySource('ACCOUNT')}
                        className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                          paySource === 'ACCOUNT'
                            ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                            : 'text-muted hover:text-foreground'
                        }`}
                      >
                        Conta
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={paySource === 'CARD'}
                        onClick={() => setPaySource('CARD')}
                        className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                          paySource === 'CARD'
                            ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                            : 'text-muted hover:text-foreground'
                        }`}
                      >
                        Cartão
                      </button>
                    </div>
                  </div>

                  {paySource === 'CARD' ? (
                    <div>
                      <label htmlFor="rule-card" className="mb-1.5 block text-[13px] font-medium text-foreground">
                        Cartão <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                      </label>
                      <Select
                        id="rule-card"
                        value={cardId}
                        onChange={setCardId}
                        required
                        placeholder="Selecione..."
                        options={cards.map((c) => ({ value: c.id, label: c.name }))}
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="account" className="mb-1.5 block text-[13px] font-medium text-foreground">
                        Conta <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                      </label>
                      <Select
                        id="account"
                        value={accountId}
                        onChange={setAccountId}
                        required
                        placeholder="Selecione..."
                        options={accounts.map((a) => ({ value: a.id, label: a.name }))}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <label htmlFor="account" className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Conta <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                  </label>
                  <Select
                    id="account"
                    value={accountId}
                    onChange={setAccountId}
                    required
                    placeholder="Selecione..."
                    options={accounts.map((a) => ({ value: a.id, label: a.name }))}
                  />
                </div>
              )}

              <div>
                <label htmlFor="notify" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Lembrar por e-mail (dias antes)
                </label>
                <input
                  id="notify"
                  type="number"
                  min="0"
                  max="30"
                  value={notifyDaysBefore}
                  onChange={(e) => setNotifyDaysBefore(e.target.value)}
                  className={inputClass}
                />
              </div>

              {editing && (
                <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="h-4 w-4 accent-brand-500"
                  />
                  Ativa
                </label>
              )}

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
                {editing ? 'Salvar alterações' : 'Criar recorrência'}
              </button>
            </form>
        </Modal>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Excluir recorrência"
        message={`Tem certeza que deseja excluir a recorrência "${confirmTarget?.description ?? ''}"? Essa ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null) }}
      />
    </div>
  )
}
