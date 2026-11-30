'use client'

import { useState } from 'react'
import { Info, LoaderCircle, Repeat, TrendingDown, TrendingUp } from '@/components/icons'
import CurrencyInput from '@/components/currency-input'
import DatePicker from '@/components/date-picker'
import Select, { type SelectOption } from '@/components/select'
import Modal from '@/components/modal'
import { formatBRL, todayLocalISO } from '@/lib/format'
import { flattenCategories } from '@/lib/category'
import type { TransactionType } from '@/lib/categories'
import type { AccountDto, CategoryDto, CreditCardDto, TransactionDto } from '@/lib/types'

type Props = {
  open: boolean
  onClose: () => void
  onSaved: () => void
  transaction?: TransactionDto | null
  accounts: AccountDto[]
  categories: CategoryDto[]
  creditCards: CreditCardDto[]
}

export default function TransactionForm({
  open,
  onClose,
  onSaved,
  transaction,
  accounts,
  categories,
  creditCards,
}: Props) {
  if (!open) return null
  return (
    <TransactionFormBody
      key={transaction?.id ?? 'new'}
      transaction={transaction ?? null}
      onClose={onClose}
      onSaved={onSaved}
      accounts={accounts}
      categories={categories}
      creditCards={creditCards}
    />
  )
}

type BodyProps = {
  transaction: TransactionDto | null
  onClose: () => void
  onSaved: () => void
  accounts: AccountDto[]
  categories: CategoryDto[]
  creditCards: CreditCardDto[]
}

function TransactionFormBody({
  transaction,
  onClose,
  onSaved,
  accounts,
  categories,
  creditCards,
}: BodyProps) {
  const [type, setType] = useState<TransactionType>(
    transaction?.transactionType ?? 'INCOME'
  )
  const [description, setDescription] = useState(transaction?.description ?? '')
  const [amount, setAmount] = useState(
    transaction ? (transaction.amount / 100).toFixed(2) : ''
  )
  const [accountId, setAccountId] = useState(
    transaction?.accountId ?? accounts[0]?.id ?? ''
  )
  const [cardId, setCardId] = useState(transaction?.creditCardId ?? '')
  const [paySource, setPaySource] = useState<'ACCOUNT' | 'CARD'>(
    transaction?.creditCardId ? 'CARD' : 'ACCOUNT'
  )
  const [categoryId, setCategoryId] = useState(
    transaction?.categoryId ?? ''
  )
  const [date, setDate] = useState(
    transaction
      ? transaction.date.slice(0, 10)
      : todayLocalISO()
  )
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [installments, setInstallments] = useState<number | ''>(
    transaction?.installmentTotal ?? ''
  )

  const availableCategories = categories.filter((c) => c.type === type)
  const selectedAccount = accounts.find((a) => a.id === accountId)
  const showTransferHint = paySource === 'ACCOUNT' && selectedAccount !== undefined && selectedAccount.type !== 'CARTEIRA'

  function switchType(next: TransactionType) {
    setType(next)
    if (!availableCategories.some((c) => c.id === categoryId)) setCategoryId('')
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (!transaction && type === 'EXPENSE' && (typeof installments !== 'number' || installments <= 0)) {
      setError('Informe o número de parcelas')
      return
    }
    setLoading(true)
    try {
      const useCard = type === 'EXPENSE' && paySource === 'CARD' && !!cardId
      const payload = {
        transactionType: type,
        description,
        amount: Number(amount),
        accountId: useCard ? '' : accountId,
        creditCardId: useCard ? cardId : null,
        categoryId: categoryId || null,
        date,
        ...(!transaction && type === 'EXPENSE' && typeof installments === 'number' && installments > 1 ? { installments } : {}),
      }
      const res = await fetch(
        transaction ? `/api/transactions/${transaction.id}` : '/api/transactions',
        {
          method: transaction ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Erro ao salvar a transação')
        return
      }
      onSaved()
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  const categoryOptions: SelectOption[] = flattenCategories(availableCategories)
  const accountOptions: SelectOption[] = accounts.map((a) => ({ value: a.id, label: a.name }))
  const cardOptions: SelectOption[] = creditCards.map((c) => ({ value: c.id, label: c.name }))

  return (
    <Modal
      open
      onClose={onClose}
      title={transaction ? 'Editar transação' : 'Nova transação'}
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
              <TrendingUp className="h-4 w-4" />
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
              <TrendingDown className="h-4 w-4" />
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
              placeholder="Ex: Mercado, Salário..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              maxLength={100}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="category" className="mb-1.5 block text-[13px] font-medium text-foreground">
              Categoria <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
            </label>
            <Select
              value={categoryId}
              onChange={setCategoryId}
              options={categoryOptions}
              placeholder="Selecione..."
              id="category"
              required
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
              <label htmlFor="date" className="mb-1.5 block text-[13px] font-medium text-foreground">
                Data <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
              </label>
              <DatePicker
                value={date}
                onChange={setDate}
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">
              Pagamento <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
            </label>

            {type === 'EXPENSE' && creditCards.length > 0 && (
              <div role="tablist" className="mb-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  role="tab"
                  aria-selected={paySource === 'ACCOUNT'}
                  onClick={() => {
                    setPaySource('ACCOUNT')
                    setCardId('')
                  }}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    paySource === 'ACCOUNT'
                      ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Conta
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={paySource === 'CARD'}
                  onClick={() => {
                    setPaySource('CARD')
                    setAccountId('')
                  }}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    paySource === 'CARD'
                      ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Cartão
                </button>
              </div>
            )}

            {type === 'EXPENSE' && paySource === 'CARD' ? (
              <Select
                value={cardId}
                onChange={setCardId}
                options={cardOptions}
                placeholder="Selecione o cartão..."
                id="card"
                required
              />
            ) : (
              <Select
                value={accountId}
                onChange={setAccountId}
                options={accountOptions}
                placeholder="Selecione..."
                id="account"
                required
              />
            )}
          </div>

          {type === 'EXPENSE' && !transaction && (
            <div>
              <label htmlFor="installments" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                <Repeat className="h-3.5 w-3.5" />
                Parcelas <span className="text-rose-500">*</span>
              </label>
              <input
                id="installments"
                type="number"
                min={1}
                required
                inputMode="numeric"
                placeholder="1"
                value={installments}
                onChange={(e) => {
                  const raw = e.target.value
                  if (raw === '') {
                    setInstallments('')
                    return
                  }
                  const v = parseInt(raw.replace(/^0+(?=\d)/, ''), 10)
                  setInstallments(isNaN(v) || v <= 0 ? '' : v)
                }}
                className={inputClass}
              />
              {typeof installments === 'number' && installments > 1 && amount && (
                <p className="mt-1 text-xs text-muted">
                  {installments}x de {formatBRL(Math.round((Math.round(Number(amount) * 100)) / installments))}
                </p>
              )}
            </div>
          )}

          {showTransferHint && (
            <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                Movimentação entre as suas contas? Aportes e retiradas de{' '}
                {selectedAccount?.name} não devem ser registrados como Saída/Entrada —
                use <span className="font-semibold">Transferir</span> na lista de
                transações para o saldo total não mudar.
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {transaction ? 'Salvar alterações' : 'Adicionar transação'}
          </button>
        </form>
    </Modal>
  )
}
