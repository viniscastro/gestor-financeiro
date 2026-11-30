'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { ArrowUpDown, Download, LoaderCircle, Plus, Search, FileText, Trash2, TrendingDown, TrendingUp, Upload } from '@/components/icons'
import { PageHeader } from '@/components/ui/page-header'
import { Button } from '@/components/ui/button'
import { inputClass } from '@/components/ui/field'
import TransactionForm from '@/components/transaction-form'
import TransactionList from '@/components/transaction-list'
import ConfirmDialog from '@/components/confirm-dialog'
import ImportModal from '@/components/import-modal'
import { descriptionWithInstallment, formatBRL, formatDate, parseLocalDate } from '@/lib/format'
import { exportTransactionsToExcel } from '@/lib/excel'
import { exportMonthlyReportPdf } from '@/lib/pdf'
import { flattenCategories } from '@/lib/category'
import type { AccountDto, CategoryDto, CreditCardDto, TransactionDto } from '@/lib/types'
import DatePicker from '@/components/date-picker'
import Select, { type SelectOption } from '@/components/select'

type TypeFilter = 'ALL' | 'INCOME' | 'EXPENSE'

function currentMonthKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TransactionDto[]>([])
  const [accounts, setAccounts] = useState<AccountDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [cards, setCards] = useState<CreditCardDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL')
  const [monthFilter, setMonthFilter] = useState(currentMonthKey)
  const [accountFilter, setAccountFilter] = useState('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TransactionDto | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<TransactionDto | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkOpen, setBulkOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    document.title = 'Transações | Gestor Financeiro'
  }, [])

  async function reload() {
    try {
      const [txRes, accRes, catRes, cardRes] = await Promise.all([
        fetch('/api/transactions', { cache: 'no-store' }),
        fetch('/api/accounts', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
        fetch('/api/cards', { cache: 'no-store' }),
      ])
      if (!txRes.ok || !accRes.ok || !catRes.ok) throw new Error('Erro ao carregar')
      setTransactions((await txRes.json()) as TransactionDto[])
      setAccounts((await accRes.json()) as AccountDto[])
      setCategories((await catRes.json()) as CategoryDto[])
      if (cardRes.ok) setCards((await cardRes.json()) as CreditCardDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar os dados.')
    }
  }

  useEffect(() => {
    let cancelled = false

    async function fetchAll() {
      try {
        const [txRes, accRes, catRes, cardRes] = await Promise.all([
          fetch('/api/transactions', { cache: 'no-store' }),
          fetch('/api/accounts', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
          fetch('/api/cards', { cache: 'no-store' }),
        ])
        if (!txRes.ok || !accRes.ok || !catRes.ok) throw new Error('Erro ao carregar')
        const data = (await txRes.json()) as TransactionDto[]
        if (!cancelled) {
          setTransactions(data)
          setAccounts((await accRes.json()) as AccountDto[])
          setCategories((await catRes.json()) as CategoryDto[])
          if (cardRes.ok) setCards((await cardRes.json()) as CreditCardDto[])
          setError('')
        }
      } catch {
        if (!cancelled) setError('Não foi possível carregar os dados.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchAll()
    return () => {
      cancelled = true
    }
  }, [])

  const months = useMemo(() => {
    const map = new Map<string, string>()
    for (const t of transactions) {
      const d = parseLocalDate(t.date)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!map.has(key)) {
        map.set(key, d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [transactions])

  const filtered = useMemo(
    () =>
      transactions.filter((t) => {
        if (typeFilter !== 'ALL' && t.transactionType !== typeFilter) return false
        if (monthFilter !== 'ALL' && !t.date.startsWith(monthFilter)) return false
        if (accountFilter !== 'ALL' && t.accountId !== accountFilter) return false
        if (categoryFilter !== 'ALL' && t.categoryId !== categoryFilter) return false
        if (dateFrom && t.date < dateFrom) return false
        if (dateTo && t.date > dateTo + 'T23:59:59') return false
        if (search) {
          const q = search.toLowerCase()
          const haystack = [
            t.description,
            t.categoryName ?? '',
            t.accountName,
          ]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(q)) return false
        }
        return true
      }),
    [transactions, typeFilter, monthFilter, accountFilter, categoryFilter, search, dateFrom, dateTo]
  )

  const totals = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of filtered) {
      if (t.transferGroupId) continue
      if (t.transactionType === 'INCOME') income += t.amount
      else expense += t.amount
    }
    return { income, expense, balance: income - expense }
  }, [filtered])

  const selectedCount = filtered.filter((t) => selectedIds.has(t.id)).length
  const allSelected = filtered.length > 0 && selectedCount === filtered.length

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        for (const t of filtered) next.delete(t.id)
      } else {
        for (const t of filtered) next.add(t.id)
      }
      return next
    })
  }

  async function confirmBulkDelete() {
    const ids = filtered.filter((t) => selectedIds.has(t.id)).map((t) => t.id)
    if (ids.length === 0) return
    const results = await Promise.all(ids.map((id) => fetch(`/api/transactions/${id}`, { method: 'DELETE' })))
    setBulkOpen(false)
    setSelectedIds(new Set())
    const ok = results.every((r) => r.ok)
    if (!ok) {
      toast.error('Algumas transações não puderam ser excluídas.')
    } else {
      toast.success(`${ids.length} transações excluídas`)
    }
    reload()
    router.refresh()
  }

  async function handleDelete(id: string) {
    const tx = transactions.find((t) => t.id === id)
    if (!tx) return
    setConfirmTarget(tx)
    setConfirmOpen(true)
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    const tx = confirmTarget
    const res = await fetch(`/api/transactions/${tx.id}`, { method: 'DELETE' })
    setConfirmOpen(false)
    setConfirmTarget(null)
    if (!res.ok) {
      toast.error('Erro ao excluir a transação.')
      return
    }
    reload()
    router.refresh()
    toast.success('Transação excluída', {
      duration: 10000,
      action: {
        label: 'Desfazer',
        onClick: () => undoCreate(tx),
      },
    })
  }

  async function undoCreate(tx: TransactionDto) {
    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transactionType: tx.transactionType,
        description: tx.description,
        amount: tx.amount / 100,
        accountId: tx.accountId,
        categoryId: tx.categoryId,
        date: tx.date,
        recurringId: tx.recurringId ?? null,
        occurrenceMonth: tx.occurrenceMonth ?? null,
      }),
    })
    if (res.ok) {
      reload()
      router.refresh()
    }
  }

  function exportExcel() {
    const rows = filtered.map((t) => ({
      date: formatDate(parseLocalDate(t.date)),
      type: t.transferGroupId
        ? 'Transferência'
        : t.transactionType === 'INCOME'
          ? 'Entrada'
          : 'Saída',
      description: t.description,
      amount: t.amount,
      accountName: t.accountName,
      categoryName: t.categoryName ?? '',
    }))
    exportTransactionsToExcel(rows)
  }

  function exportPdf() {
    const rows = filtered.map((t) => ({
      date: formatDate(parseLocalDate(t.date)),
      type: t.transferGroupId
        ? 'Transferencia'
        : t.transactionType === 'INCOME'
          ? 'Entrada'
          : 'Saida',
      description: descriptionWithInstallment(t.description, t.installmentCurrent, t.installmentTotal),
      amount: t.amount,
      accountName: t.accountName,
      categoryName: t.categoryName ?? '',
    }))

    const monthLabel = monthFilter !== 'ALL'
      ? months.find(([k]) => k === monthFilter)?.[1] ?? monthFilter
      : 'Todos os meses'

    exportMonthlyReportPdf(monthLabel, totals, rows)
  }

  function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    reload()
    router.refresh()
  }

  const typeOptions: SelectOption[] = [
    { value: 'ALL', label: 'Todas' },
    { value: 'INCOME', label: 'Entradas' },
    { value: 'EXPENSE', label: 'Saídas' },
  ]

  const accountOptions = [
    { value: 'ALL', label: 'Todas as contas' },
    ...accounts.map((a) => ({ value: a.id, label: a.name })),
  ]

  const categoryOptions = [
    { value: 'ALL', label: 'Todas as categorias' },
    ...flattenCategories(categories),
  ]

  const monthOptions = useMemo(() => {
    const prev = Array.from(months)
    const now = new Date()
    const currentLabel = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    const currentEntry = [currentMonthKey(), currentLabel] as [string, string]
    const entries = prev.some(([k]) => k === currentEntry[0]) ? prev : [currentEntry, ...prev]
    return [
      { value: 'ALL', label: 'Todos os meses' },
      ...entries.map(([key, label]) => ({ value: key, label })),
    ]
  }, [months])

  const hasExtraFilters =
    search !== '' ||
    typeFilter !== 'ALL' ||
    accountFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    dateFrom !== '' ||
    dateTo !== ''

  function clearFilters() {
    setSearch('')
    setTypeFilter('ALL')
    setAccountFilter('ALL')
    setCategoryFilter('ALL')
    setDateFrom('')
    setDateTo('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transações"
        description="Entradas e saídas em um só lugar"
        actions={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(true)}>
              <Upload aria-hidden="true" className="h-4 w-4" />
              Importar
            </Button>
            <Button variant="secondary" onClick={exportExcel} disabled={filtered.length === 0} title="Exportar para Excel">
              <Download aria-hidden="true" className="h-4 w-4" />
              Excel
            </Button>
            <Button variant="secondary" onClick={exportPdf} disabled={filtered.length === 0} title="Exportar para PDF">
              <FileText aria-hidden="true" className="h-4 w-4" />
              PDF
            </Button>
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              <Plus aria-hidden="true" weight="bold" className="h-4 w-4" />
              Nova transação
            </Button>
          </>
        }
      />

      <div className="surface grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Entradas', value: totals.income, Icon: TrendingUp, tone: 'text-emerald-600 dark:text-emerald-400', chip: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' },
          { label: 'Saídas', value: totals.expense, Icon: TrendingDown, tone: 'text-foreground', chip: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400' },
          {
            label: 'Resultado',
            value: totals.balance,
            Icon: ArrowUpDown,
            tone: totals.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400',
            chip: 'bg-brand-50 text-brand-600 dark:bg-brand-500/12 dark:text-brand-300',
          },
        ].map(({ label, value, Icon, tone, chip }) => (
          <div key={label} className="flex items-center gap-3 p-4 sm:p-5">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${chip}`}>
              <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted">{label}</p>
              <p className={`num truncate text-lg font-semibold tracking-tight ${tone}`}>{formatBRL(value)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="surface space-y-3 p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative min-w-52 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              aria-label="Buscar transações"
              placeholder="Buscar por descrição, categoria ou conta..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputClass} pl-9`}
            />
          </div>
          <Select
            value={monthFilter}
            onChange={setMonthFilter}
            options={monthOptions}
            className="lg:w-52"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <Select value={typeFilter} onChange={(v) => setTypeFilter(v as TypeFilter)} options={typeOptions} />
          <Select value={accountFilter} onChange={setAccountFilter} options={accountOptions} />
          <Select value={categoryFilter} onChange={setCategoryFilter} options={categoryOptions} />
          <DatePicker value={dateFrom} onChange={setDateFrom} />
          <DatePicker value={dateTo} onChange={setDateTo} />
        </div>
        {(hasExtraFilters || filtered.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
            {filtered.length > 0 && (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-border-strong accent-brand-600"
                />
                Selecionar todas
                <span className="num font-semibold text-foreground">{filtered.length}</span>
              </label>
            )}
            {hasExtraFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-medium text-brand-600 transition hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
              >
                Limpar filtros
              </button>
            )}
            {selectedCount > 0 && (
              <Button variant="danger" size="sm" className="ml-auto" onClick={() => setBulkOpen(true)}>
                <Trash2 aria-hidden="true" className="h-4 w-4" />
                Excluir {selectedCount} {selectedCount === 1 ? 'selecionada' : 'selecionadas'}
              </Button>
            )}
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
      ) : (
        <TransactionList
          transactions={filtered}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onEdit={(t) => {
            setEditing(t)
            setFormOpen(true)
          }}
          onDelete={handleDelete}
        />
      )}

      <TransactionForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSaved={handleSaved}
        transaction={editing}
        accounts={accounts}
        categories={categories}
        creditCards={cards}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Excluir transação"
        message="Tem certeza que deseja excluir esta transação? Essa ação não pode ser desfeita."
        onConfirm={confirmDelete}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null) }}
      />

      <ConfirmDialog
        open={bulkOpen}
        title="Excluir transações"
        message={`Tem certeza que deseja excluir ${selectedCount} transação(ões) selecionada(s)? Essa ação não pode ser desfeita.`}
        onConfirm={confirmBulkDelete}
        onCancel={() => { setBulkOpen(false); setSelectedIds(new Set()) }}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSaved={() => { setImportOpen(false); reload(); router.refresh() }}
        accounts={accounts}
      />
    </div>
  )
}
