'use client'

import { useState } from 'react'
import { ArrowRightLeft, LoaderCircle } from '@/components/icons'
import CurrencyInput from '@/components/currency-input'
import DatePicker from '@/components/date-picker'
import Select from '@/components/select'
import Modal from '@/components/modal'
import { todayLocalISO } from '@/lib/format'
import type { AccountDto } from '@/lib/types'

type Props = {
  open: boolean
  accounts: AccountDto[]
  onClose: () => void
  onDone: () => void
}

export default function TransferForm({ open, accounts, onClose, onDone }: Props) {
  const [fromAccountId, setFromAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayLocalISO())
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!open) return null

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromAccountId,
          toAccountId,
          amount: Number(amount),
          date,
          description: description || '',
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Erro ao fazer a transferência')
        return
      }
      setFromAccountId('')
      setToAccountId('')
      setAmount('')
      setDescription('')
      onDone()
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  return (
    <Modal open onClose={onClose} title="Transferência entre contas">

      <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fromAccount" className="mb-1.5 block text-[13px] font-medium text-foreground">
              Da conta <span className="text-rose-500">*</span>
            </label>
            <Select
              value={fromAccountId}
              onChange={setFromAccountId}
              options={accounts.map((a) => ({ value: a.id, label: a.name }))}
              id="fromAccount"
              required
            />
          </div>

          <div>
            <label htmlFor="toAccount" className="mb-1.5 block text-[13px] font-medium text-foreground">
              Para a conta <span className="text-rose-500">*</span>
            </label>
            <Select
              value={toAccountId}
              onChange={setToAccountId}
              options={accounts
                  .filter((a) => a.id !== fromAccountId)
                  .map((a) => ({ value: a.id, label: a.name }))}
              id="toAccount"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="amount" className="mb-1.5 block text-[13px] font-medium text-foreground">
                Valor (R$) <span className="text-rose-500">*</span>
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
              <label htmlFor="date" className="mb-1.5 block text-[13px] font-medium text-foreground">
                Data <span className="text-rose-500">*</span>
              </label>
              <DatePicker
                value={date}
                onChange={setDate}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="mb-1.5 block text-[13px] font-medium text-foreground">
              Descrição (opcional)
            </label>
            <input
              id="description"
              type="text"
              placeholder="Ex: Economia"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={100}
              className={inputClass}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRightLeft className="h-4 w-4" />
            )}
            Transferir
          </button>
        </form>
    </Modal>
  )
}
