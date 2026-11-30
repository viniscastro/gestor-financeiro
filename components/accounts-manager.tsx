'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRightLeft, GripVertical, LoaderCircle, Pencil, Plus, Trash2, Wallet } from '@/components/icons'
import { CATEGORY_COLORS } from '@/lib/categories'
import ConfirmDialog from '@/components/confirm-dialog'
import TransferForm from '@/components/transfer-form'
import ColorPicker from '@/components/color-picker'
import Modal from '@/components/modal'
import { formatBRL } from '@/lib/format'
import type { AccountDto, AccountTypeDto } from '@/lib/types'
import { toast } from 'sonner'
import CurrencyInput from '@/components/currency-input'
import Select from '@/components/select'

export default function AccountsManager() {
  const [accounts, setAccounts] = useState<AccountDto[]>([])
  const [accountTypes, setAccountTypes] = useState<AccountTypeDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<AccountDto | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0])
  const [initialBalance, setInitialBalance] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<AccountDto | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const dragItem = useRef<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [touchDragging, setTouchDragging] = useState(false)
  const touchCurrentIndex = useRef<number | null>(null)

  useEffect(() => {
    function onStart(e: TouchEvent) {
      const grip = (e.target as HTMLElement).closest('[data-touch-grip]')
      if (!grip) return
      e.preventDefault()
      const card = grip.closest('[data-account-index]')
      if (!card) return
      const idx = Number(card.getAttribute('data-account-index'))
      if (isNaN(idx)) return
      touchCurrentIndex.current = idx
      dragItem.current = idx
      setTouchDragging(true)
    }
    document.addEventListener('touchstart', onStart, { passive: false })
    return () => document.removeEventListener('touchstart', onStart)
  }, [])

  async function reload() {
    try {
      const res = await fetch('/api/accounts', { cache: 'no-store' })
      if (!res.ok) throw new Error('Erro ao carregar')
      setAccounts((await res.json()) as AccountDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar as contas.')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function fetchAccounts() {
      try {
        const [res, typesRes] = await Promise.all([
          fetch('/api/accounts', { cache: 'no-store' }),
          fetch('/api/account-types', { cache: 'no-store' }),
        ])
        if (!res.ok || !typesRes.ok) throw new Error('Erro ao carregar')
        const data = (await res.json()) as AccountDto[]
        const typeData = (await typesRes.json()) as AccountTypeDto[]
        if (!cancelled) {
          setAccounts(data)
          setAccountTypes(typeData)
          setError('')
        }
      } catch {
        if (!cancelled) setError('Não foi possível carregar as contas.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAccounts()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!touchDragging) return
    function onMove(e: TouchEvent) {
      if (touchCurrentIndex.current === null) return
      e.preventDefault()
      const touch = e.touches[0]
      const el = document.elementFromPoint(touch.clientX, touch.clientY)
      if (!el) return
      const card = el.closest('[data-account-index]')
      if (card) {
        const idx = Number(card.getAttribute('data-account-index'))
        if (!isNaN(idx)) setDragOverIndex(idx)
      }
    }
    function onEnd() {
      if (dragItem.current !== null && dragOverIndex !== null && dragItem.current !== dragOverIndex) {
        const updated = [...accounts]
        const [moved] = updated.splice(dragItem.current, 1)
        updated.splice(dragOverIndex, 0, moved)
        setAccounts(updated)
        fetch('/api/accounts', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: updated.map((a) => a.id) }),
        })
      }
      setTouchDragging(false)
      setDragOverIndex(null)
      touchCurrentIndex.current = null
    }
    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('touchend', onEnd)
    document.addEventListener('touchcancel', onEnd)
    return () => {
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [touchDragging, dragOverIndex, accounts])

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
    const updated = [...accounts]
    const [moved] = updated.splice(dragItem.current, 1)
    updated.splice(dragOverIndex, 0, moved)
    setAccounts(updated)
    fetch('/api/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: updated.map((a) => a.id) }),
    })
    setDragOverIndex(null)
    dragItem.current = null
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  function openCreate() {
    setEditing(null)
    setName('')
    setType('')
    setColor(CATEGORY_COLORS[0])
    setInitialBalance('')
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(account: AccountDto) {
    setEditing(account)
    setName(account.name)
    setType(account.type)
    setColor(account.color)
    setInitialBalance(String(account.initialBalance / 100))
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        name,
        type,
        color,
        initialBalance: Number(initialBalance || 0),
      }
      const res = await fetch(
        editing ? `/api/accounts/${editing.id}` : '/api/accounts',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFormError(data.error ?? 'Erro ao salvar a conta')
        return
      }
      setModalOpen(false)
      await reload()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(account: AccountDto) {
    setConfirmTarget(account)
    setConfirmOpen(true)
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    const res = await fetch(`/api/accounts/${confirmTarget.id}`, { method: 'DELETE' })
    setConfirmOpen(false)
    setConfirmTarget(null)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error ?? 'Erro ao excluir a conta.')
      return
    }
    await reload()
    toast.success('Conta excluída', {
      action: {
        label: 'Desfazer',
        onClick: () => undoCreate(confirmTarget!),
      },
    })
  }

  async function undoCreate(account: AccountDto) {
    const res = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: account.name,
        type: account.type,
        color: account.color,
        initialBalance: account.initialBalance / 100,
      }),
    })
    if (res.ok) {
      await reload()
    }
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  const accountTypeLabel = (slug: string) =>
    accountTypes.find((t) => t.slug === slug)?.name ?? slug

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0)

  const positiveTotal = accounts.reduce((sum, a) => sum + Math.max(0, a.balance), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">Contas</h1>
          <p className="text-sm text-muted">
            Gerencie suas contas e saldos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTransferOpen(true)}
            disabled={accounts.length < 2}
            title={accounts.length < 2 ? 'Crie pelo menos 2 contas para transferir' : undefined}
            className="flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground shadow-card transition hover:border-border-strong hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:disabled:hover:bg-transparent"
          >
            <ArrowRightLeft aria-hidden="true" className="h-4 w-4" />
            Transferir
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Nova conta
          </button>
        </div>
      </div>

      <div className="surface p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-muted">Saldo total</p>
            <p
              className={`num mt-1 text-3xl font-semibold tracking-tight ${
                totalBalance < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
              }`}
            >
              {formatBRL(totalBalance)}
            </p>
          </div>
          <p className="text-sm text-muted">
            <span className="num font-semibold text-foreground">{accounts.length}</span>{' '}
            {accounts.length === 1 ? 'conta' : 'contas'}
          </p>
        </div>
        {positiveTotal > 0 && (
          <>
            <div className="mt-4 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              {accounts
                .filter((a) => a.balance > 0)
                .map((a) => (
                  <div
                    key={a.id}
                    className="h-full first:rounded-l-full last:rounded-r-full"
                    style={{ width: `${(a.balance / positiveTotal) * 100}%`, backgroundColor: a.color }}
                    title={`${a.name}: ${formatBRL(a.balance)}`}
                  />
                ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {accounts
                .filter((a) => a.balance > 0)
                .map((a) => (
                  <li key={a.id} className="flex items-center gap-1.5 text-xs text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: a.color }} />
                    {a.name}
                    <span className="num font-medium text-foreground">
                      {Math.round((a.balance / positiveTotal) * 100)}%
                    </span>
                  </li>
                ))}
            </ul>
          </>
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
      ) : accounts.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-surface/50 px-6 py-12 text-center">
          <Wallet aria-hidden="true" className="mb-1 h-12 w-12 rounded-xl border border-border bg-surface-2 p-3 text-muted" />
          <p className="mt-3 text-sm font-medium text-foreground">
            Nenhuma conta criada ainda.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {accounts.map((account, index) => (
            <div
              key={account.id}
              data-account-index={index}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragEnter={() => handleDragEnter(index)}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              className={`group surface relative overflow-clip p-5 transition hover:border-border-strong ${
                dragOverIndex === index ? 'ring-2 ring-brand-500' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <div
                      data-touch-grip
                      className="-ml-2 flex h-10 w-5 touch-none cursor-grab items-center justify-center text-slate-300 transition hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"
                      title="Arrastar para reordenar"
                    >
                      <GripVertical aria-hidden="true" className="h-5 w-5" />
                    </div>
                    <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ backgroundImage: `linear-gradient(135deg, ${account.color}, ${account.color}cc)` }}
                    aria-hidden="true"
                  >
                    <Wallet aria-hidden="true" weight="fill" className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {account.name}
                    </p>
                    <p className="text-xs text-muted">{accountTypeLabel(account.type)}</p>
                  </div>
                </div>
                <div className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => openEdit(account)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
                    aria-label="Editar"
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(account)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    aria-label="Excluir"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-5 text-xs text-muted">Saldo atual</p>
              <p
                className={`num mt-0.5 text-2xl font-semibold tracking-tight ${
                  account.balance >= 0 ? 'text-foreground' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatBRL(account.balance)}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                <span>
                  Saldo inicial <span className="num font-medium text-foreground">{formatBRL(account.initialBalance)}</span>
                </span>
                {(() => {
                  const diff = account.balance - account.initialBalance
                  if (diff === 0) return null
                  return (
                    <span className={`num font-semibold ${diff > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {diff > 0 ? '+' : '−'}{formatBRL(Math.abs(diff))}
                    </span>
                  )
                })()}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Editar conta' : 'Nova conta'}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Nome <span className="text-rose-500">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="Ex: Carteira, Nubank..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={60}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="type" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Tipo
                </label>
                <Select
                  value={type}
                  onChange={setType}
                  options={accountTypes.map((t) => ({ value: t.slug, label: t.name }))}
                  placeholder="Selecione..."
                  id="type"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Cor
                </label>
                <ColorPicker value={color} onChange={setColor} />
              </div>
              <div>
                <label htmlFor="initialBalance" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Saldo inicial (R$)
                </label>
                <CurrencyInput
                  id="initialBalance"
                  value={initialBalance}
                  onChange={setInitialBalance}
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
                {editing ? 'Salvar alterações' : 'Criar conta'}
              </button>
            </form>
        </Modal>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Excluir conta"
        message={`Tem certeza que deseja excluir a conta "${confirmTarget?.name ?? ''}"? Essa ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null) }}
      />
      <TransferForm
        open={transferOpen}
        accounts={accounts}
        onClose={() => setTransferOpen(false)}
        onDone={() => {
          setTransferOpen(false)
          reload()
        }}
      />
    </div>
  )
}
