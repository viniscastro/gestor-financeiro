'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  CreditCard,
  FileText,
  GripVertical,
  LoaderCircle,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Upload,
} from '@/components/icons'
import CategoryIcon from '@/components/category-icon'
import { PageHeader } from '@/components/ui/page-header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import jsPDF from 'jspdf'
import autoTable, { type CellInput } from 'jspdf-autotable'
import Modal from '@/components/modal'
import ConfirmDialog from '@/components/confirm-dialog'
import ColorPicker from '@/components/color-picker'
import CurrencyInput from '@/components/currency-input'
import DatePicker from '@/components/date-picker'
import Select from '@/components/select'
import { toast } from 'sonner'
import { CATEGORY_COLORS } from '@/lib/categories'
import { descriptionWithInstallment, formatBRL, todayLocalISO } from '@/lib/format'
import { flattenCategories } from '@/lib/category'
import type { AccountDto, CategoryDto, CreditCardDto, CreditCardStatementDto, TransactionDto } from '@/lib/types'
import { parseCardCsv, parseCardOfx } from '@/lib/card-import'

type CardForm = {
  name: string
  last4: string
  creditLimit: string
  closingDay: string
  dueDay: string
  color: string
}

const emptyForm: CardForm = {
  name: '',
  last4: '',
  creditLimit: '',
  closingDay: '1',
  dueDay: '10',
  color: CATEGORY_COLORS[0],
}

function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  return `${names[(m ?? 0) - 1] ?? ''}/${y}`
}

function formatDDMMYYYY(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00')
  if (isNaN(d.getTime())) return dateStr
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${d.getFullYear()}`
}


// Escurece (amt < 0) ou clareia (amt > 0) uma cor hex, para o gradiente do cartão.
function shade(hex: string, amt: number) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6)
  const n = parseInt(full, 16)
  if (Number.isNaN(n)) return hex
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)
  )
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

export default function CardsManager() {
  const [cards, setCards] = useState<CreditCardDto[]>([])
  const [statements, setStatements] = useState<CreditCardStatementDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CreditCardDto | null>(null)
  const [form, setForm] = useState<CardForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const [confirmCard, setConfirmCard] = useState<CreditCardDto | null>(null)

  const [expanded, setExpanded] = useState<string | null>(null)
  const [cardTx, setCardTx] = useState<Record<string, TransactionDto[]>>({})
  const [selectedMonth, setSelectedMonth] = useState<Record<string, string>>({})
  

  const dragItem = useRef<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [touchDragging, setTouchDragging] = useState(false)
  const touchCurrentIndex = useRef<number | null>(null)

  const [addOpen, setAddOpen] = useState(false)
  const [addCardId, setAddCardId] = useState('')
  const [addDesc, setAddDesc] = useState('')
  const [addAmount, setAddAmount] = useState('')
  const [addDate, setAddDate] = useState<string>(todayLocalISO())
  const [addCategory, setAddCategory] = useState('')
  const [addSaving, setAddSaving] = useState(false)
  const [addInstallments, setAddInstallments] = useState('')

  const [editTx, setEditTx] = useState<TransactionDto | null>(null)
  const [editDesc, setEditDesc] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [editSaving, setEditSaving] = useState(false)

  const [importOpen, setImportOpen] = useState(false)
  const [importCardId, setImportCardId] = useState('')
  const [importCategory, setImportCategory] = useState('')
  const [importSaving, setImportSaving] = useState(false)
  const [parsedPreview, setParsedPreview] = useState<
    { date: string; description: string; amountCents: number; type: 'INCOME' | 'EXPENSE' }[] | null
  >(null)
  const [previewSelected, setPreviewSelected] = useState<Set<number>>(new Set())

  const [accounts, setAccounts] = useState<AccountDto[]>([])
  const [payStmt, setPayStmt] = useState<CreditCardStatementDto | null>(null)
  const [payAccId, setPayAccId] = useState('')
  const [paySaving, setPaySaving] = useState(false)

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE')
  const categoryOptions = flattenCategories(expenseCategories)

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  async function reload() {
    try {
      const [cardsRes, stmtsRes, categoriesRes, accRes] = await Promise.all([
        fetch('/api/cards', { cache: 'no-store' }),
        fetch('/api/cards/statements', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
        fetch('/api/accounts', { cache: 'no-store' }),
      ])
      if (cardsRes.ok) setCards((await cardsRes.json()) as CreditCardDto[])
      if (stmtsRes.ok) setStatements((await stmtsRes.json()) as CreditCardStatementDto[])
      if (categoriesRes.ok) setCategories((await categoriesRes.json()) as CategoryDto[])
      if (accRes.ok) setAccounts((await accRes.json()) as AccountDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar os cartões.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- busca inicial; o estado muda só após a resposta da rede
    reload()
  }, [])

  useEffect(() => {
    function onStart(e: TouchEvent) {
      const grip = (e.target as HTMLElement).closest('[data-touch-grip]')
      if (!grip) return
      e.preventDefault()
      const li = grip.closest('[data-drag-index]')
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
      const li = el?.closest('[data-drag-index]') as HTMLElement | null
      if (li) {
        const idx = Number(li.getAttribute('data-drag-index'))
        if (!isNaN(idx)) setDragOverIndex(idx)
      }
    }
    function onEnd() {
      if (
        dragItem.current !== null &&
        dragOverIndex !== null &&
        dragItem.current !== dragOverIndex
      ) {
        const updated = [...cards]
        const [moved] = updated.splice(dragItem.current, 1)
        updated.splice(dragOverIndex, 0, moved)
        setCards(updated)
        const ids = updated.map((c) => c.id)
        fetch('/api/cards', {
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
  }, [touchDragging, dragOverIndex, cards])

  function handleDragStart(index: number) {
    dragItem.current = index
  }

  function handleDragEnter(index: number) {
    setDragOverIndex(index)
  }

  function handleDragEnd() {
    if (dragItem.current === null || dragOverIndex === null || dragItem.current === dragOverIndex) {
      setDragOverIndex(null)
      dragItem.current = null
      return
    }
    const updated = [...cards]
    const [moved] = updated.splice(dragItem.current, 1)
    updated.splice(dragOverIndex, 0, moved)
    setCards(updated)
    const ids = updated.map((c) => c.id)
    fetch('/api/cards', {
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

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(card: CreditCardDto) {
    setEditing(card)
    setForm({
      name: card.name,
      last4: card.last4 ?? '',
      creditLimit: (card.creditLimit / 100).toFixed(2),
      closingDay: String(card.closingDay),
      dueDay: String(card.dueDay),
      color: card.color,
    })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const limitValue = Number(form.creditLimit)
    if (!limitValue || limitValue <= 0) {
      setFormError('Informe o limite do cartão')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        name: form.name,
        last4: form.last4,
        creditLimit: limitValue,
        closingDay: Math.min(28, Math.max(1, Number(form.closingDay) || 1)),
        dueDay: Math.min(28, Math.max(1, Number(form.dueDay) || 1)),
        color: form.color,
      }
      const res = await fetch(editing ? `/api/cards/${editing.id}` : '/api/cards', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setFormError(data.error ?? 'Erro ao salvar o cartão')
        return
      }
      toast.success(editing ? 'Cartão atualizado' : 'Cartão criado')
      setModalOpen(false)
      reload()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirmCard) return
    const res = await fetch(`/api/cards/${confirmCard.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Cartão excluído')
      setCards((prev) => prev.filter((c) => c.id !== confirmCard.id))
      setStatements((prev) => prev.filter((s) => s.cardId !== confirmCard.id))
    } else {
      toast.error('Erro ao excluir cartão')
    }
    setConfirmCard(null)
  }

  // Nenhum mês vem selecionado: as compras só aparecem depois que a pessoa
  // escolhe uma fatura, e ao recolher o cartão a escolha é descartada.
  function toggleExpand(cardId: string) {
    const willOpen = expanded !== cardId
    setExpanded(willOpen ? cardId : null)
    setSelectedMonth((prev) => {
      const next = { ...prev }
      delete next[cardId]
      return next
    })
    setCardTx((prev) => {
      const next = { ...prev }
      delete next[cardId]
      return next
    })
  }

  async function reloadSelectedMonth(cardId: string) {
    const month = selectedMonth[cardId]
    if (month) await loadMonth(cardId, month)
  }

  async function loadMonth(cardId: string, month: string) {
    try {
      const url = `/api/cards/${cardId}/transactions${month ? `?month=${month}` : ''}`
      const res = await fetch(url, { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as TransactionDto[]
        setCardTx((prev) => ({ ...prev, [cardId]: data }))
      }
    } catch {}
  }

  function changeMonth(cardId: string, month: string) {
    setSelectedMonth((prev) => ({ ...prev, [cardId]: month }))
    setCardTx((prev) => ({ ...prev, [cardId]: [] }))
    loadMonth(cardId, month)
  }

  function daysUntilDue(s: CreditCardStatementDto): number {
    const due = new Date(s.dueDate + 'T12:00:00')
    due.setHours(0, 0, 0, 0)
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    return Math.round((due.getTime() - now.getTime()) / 86_400_000)
  }

  function isOverdue(s: CreditCardStatementDto): boolean {
    return s.status === 'OPEN' && s.totalAmount > 0 && daysUntilDue(s) < 0
  }

  // Liberado de 7 dias antes do vencimento em diante, inclusive depois de
  // vencida: a fatura só passa a constar como paga quando a pessoa confirma.
  function canPayStatement(s: CreditCardStatementDto): boolean {
    if (s.status !== 'OPEN') return false
    if (s.totalAmount <= 0) return false
    return daysUntilDue(s) <= 7
  }

  function openPay(s: CreditCardStatementDto) {
    setPayStmt(s)
    setPayAccId(accounts[0]?.id ?? '')
  }

  async function confirmPay() {
    if (!payStmt || !payAccId) return
    setPaySaving(true)
    try {
      const res = await fetch('/api/bills/statement-paid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statementId: payStmt.id, accountId: payAccId }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Erro ao marcar a fatura como paga')
        return
      }
      toast.success('Fatura marcada como paga')
      setPayStmt(null)
      await reload()
    } finally {
      setPaySaving(false)
    }
  }

  async function handleAddPurchase(e: React.FormEvent) {
    e.preventDefault()
    setAddSaving(true)
    try {
      const res = await fetch(`/api/cards/${addCardId}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: addDesc,
          amount: Number(addAmount),
          date: addDate,
          categoryId: addCategory || null,
          transactionType: 'EXPENSE',
          installments: addInstallments ? Math.max(1, Math.min(48, Number(addInstallments))) : 1,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Erro ao adicionar')
        return
      }
      toast.success('Compra adicionada')
      setAddOpen(false)
      reload()
      await reloadSelectedMonth(addCardId)
    } finally {
      setAddSaving(false)
    }
  }

  async function handleImportFile(file: File) {
    const text = await file.text()
    const ext = file.name.split('.').pop()?.toLowerCase()
    const parsed = ext === 'csv' ? parseCardCsv(text) : parseCardOfx(text)
    if (parsed.length === 0) {
      toast.error('Nenhuma transação reconhecida no arquivo')
      return
    }
    setImportSaving(false)
    setParsedPreview(parsed)
    setPreviewSelected(new Set(parsed.map((t, i) => (t.type === 'EXPENSE' ? i : -1)).filter((i) => i >= 0)))
  }

  function togglePreview(index: number) {
    setPreviewSelected((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  function toggleAllPreview() {
    setPreviewSelected((prev) => {
      if (parsedPreview && prev.size === parsedPreview.length) return new Set()
      return parsedPreview ? new Set(parsedPreview.map((_, i) => i)) : prev
    })
  }

  async function confirmImport() {
    if (!parsedPreview) return
    const transactions = parsedPreview.map((t, i) => ({
      ...t,
      abate: previewSelected.has(i),
    }))
    setImportSaving(true)
    try {
      const res = await fetch(`/api/cards/${importCardId}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactions,
          categoryId: importCategory || null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Erro ao importar')
        return
      }
      toast.success(`${data.imported ?? transactions.length} transações importadas`)
      setImportOpen(false)
      setParsedPreview(null)
      setPreviewSelected(new Set())
      reload()
      await reloadSelectedMonth(importCardId)
    } finally {
      setImportSaving(false)
    }
  }

  function openEditTx(t: TransactionDto) {
    setEditTx(t)
    setEditDesc(t.description)
    setEditAmount((t.amount / 100).toFixed(2))
    setEditDate(t.date.slice(0, 10))
    setEditCategory(t.categoryId ?? '')
  }

  async function handleEditTx(e: React.FormEvent) {
    e.preventDefault()
    if (!editTx) return
    setEditSaving(true)
    try {
      const res = await fetch(`/api/transactions/${editTx.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionType: editTx.transactionType,
          description: editDesc,
          amount: Number(editAmount),
          date: editDate,
          categoryId: editCategory || null,
          creditCardId: editTx.creditCardId,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Erro ao editar a compra')
        return
      }
      toast.success('Compra atualizada')
      setEditTx(null)
      const cardId = editTx.creditCardId
      if (cardId) await reloadSelectedMonth(cardId)
      reload()
    } finally {
      setEditSaving(false)
    }
  }

  function printStatementPdf(card: CreditCardDto, monthKey: string, tx: TransactionDto[]) {
    if (!monthKey || tx.length === 0) return
    const items = tx.filter((t) => t.transactionType === 'EXPENSE')
    const discounts = tx.filter((t) => t.transactionType === 'INCOME')
    const total = items.reduce((s, t) => s + t.amount, 0) - discounts.reduce((s, t) => s + t.amount, 0)
    const rows: CellInput[][] = tx.map((t) => {
      const label = t.transactionType === 'INCOME' ? ' (estorno)' : ''
      const description = descriptionWithInstallment(
        t.description,
        t.installmentCurrent,
        t.installmentTotal
      )
      return [
        formatDDMMYYYY(t.date.slice(0, 10)),
        String(description + label),
        formatBRL(t.amount),
      ]
    })

    const doc = new jsPDF()
    doc.setFontSize(20)
    doc.text(card.name, 14, 20)
    doc.setFontSize(11)
    doc.setTextColor(100)
    doc.text(`Fatura ${monthLabel(monthKey)}`, 14, 28)
    doc.setTextColor(0)
    autoTable(doc, {
      startY: 36,
      head: [['Data', 'Produto', 'Valor']],
      body: rows,
      theme: 'striped',
      headStyles: { fillColor: [124, 58, 237], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 243, 255] },
    })
    const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY ?? 36
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text(`Total: ${formatBRL(total)}`, 196, finalY + 12, { align: 'right' })
    doc.save(`${card.name}.pdf`)
  }

  if (loading) {
    return (
      <div className="surface flex items-center justify-center p-16">
        <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cartões"
        description="Limites, faturas e importação de extratos"
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" weight="bold" className="h-4 w-4" />
            Novo cartão
          </Button>
        }
      />

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>
      )}

      {cards.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={<CreditCard />}
            title="Nenhum cartão cadastrado"
            description="Cadastre um cartão para acompanhar limite e faturas."
            action={
              <Button variant="secondary" size="sm" onClick={openCreate}>
                <Plus aria-hidden="true" weight="bold" className="h-3.5 w-3.5" />
                Novo cartão
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {cards.map((card, index) => {
            const isOpen = expanded === card.id
            const tx = cardTx[card.id] ?? []
            const month = selectedMonth[card.id] ?? ''
            const cardStatements = statements.filter((s) => s.cardId === card.id)
            const activeMonth = month
            // Sem mês escolhido, o uso do limite considera as faturas ainda não
            // pagas: as pagas já liberaram o limite.
            const spent = activeMonth
              ? cardStatements.find((s) => s.monthKey === activeMonth)?.totalAmount ?? 0
              : cardStatements.filter((s) => s.status !== 'PAID').reduce((sum, s) => sum + s.totalAmount, 0)
            const spentPct = card.creditLimit > 0 ? Math.min(100, Math.round((spent / card.creditLimit) * 100)) : 0
            const available = Math.max(0, card.creditLimit - spent)
            const overdueCount = cardStatements.filter(isOverdue).length
            return (
              <div
                key={card.id}
                data-drag-index={index}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragEnd={handleDragEnd}
                onDragOver={handleDragOver}
                className={`surface overflow-clip transition ${
                  dragOverIndex === index ? 'ring-2 ring-brand-500' : ''
                }`}
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                  <div className="flex items-center gap-3 sm:contents">
                    <div
                      data-touch-grip
                      className="hidden h-10 w-5 shrink-0 cursor-grab touch-none items-center justify-center text-slate-300 transition hover:text-slate-500 sm:flex dark:text-slate-600 dark:hover:text-slate-400"
                      title="Arrastar para reordenar"
                    >
                      <GripVertical aria-hidden="true" className="h-5 w-5" />
                    </div>

                    {/* Cartão "físico" na cor escolhida */}
                    <button
                      type="button"
                      onClick={() => toggleExpand(card.id)}
                      aria-label={`${isOpen ? 'Recolher' : 'Ver faturas de'} ${card.name}`}
                      className="relative isolate flex h-[92px] w-[148px] shrink-0 flex-col justify-between overflow-hidden rounded-xl p-3 text-left text-white shadow-[0_10px_24px_-12px_rgb(0_0_0/0.5)] ring-1 ring-black/5 transition hover:-translate-y-0.5 sm:h-[108px] sm:w-[172px]"
                      style={{ backgroundImage: `linear-gradient(135deg, ${card.color} 0%, ${shade(card.color, -0.45)} 100%)` }}
                    >
                      <span aria-hidden="true" className="absolute -right-6 -top-10 -z-10 h-28 w-28 rounded-full bg-white/15 blur-sm" />
                      <span aria-hidden="true" className="absolute -bottom-12 -left-8 -z-10 h-28 w-28 rounded-full bg-black/15" />
                      <span className="flex items-start justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold tracking-wide text-white/90">{card.name}</span>
                        <span aria-hidden="true" className="flex shrink-0 -space-x-1.5">
                          <span className="h-4 w-4 rounded-full bg-white/70" />
                          <span className="h-4 w-4 rounded-full bg-white/40" />
                        </span>
                      </span>
                      <span aria-hidden="true" className="h-5 w-7 rounded-[4px] bg-gradient-to-br from-amber-200 to-amber-400 opacity-90 shadow-inner" />
                      <span className="font-mono text-[12px] tracking-[0.18em] text-white/90">
                        •••• {card.last4 || '0000'}
                      </span>
                    </button>

                    <div className="flex min-w-0 flex-1 items-start justify-between gap-2 sm:hidden">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{card.name}</p>
                        <p className="num text-xs text-muted">Limite {formatBRL(card.creditLimit)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="hidden items-center gap-2 sm:flex">
                      <p className="truncate text-base font-semibold text-foreground">{card.name}</p>
                      {overdueCount > 0 && (
                        <Badge tone="danger" dot>
                          {overdueCount === 1 ? '1 fatura vencida' : `${overdueCount} faturas vencidas`}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-0.5 hidden flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted sm:flex">
                      <span>Fecha dia {card.closingDay}</span>
                      <span aria-hidden="true">•</span>
                      <span>Vence dia {card.dueDay}</span>
                    </div>

                    <div className="mt-3">
                      <div className="mb-1.5 flex items-end justify-between gap-3 text-xs">
                        <span className="text-muted">
                          {activeMonth ? `Fatura de ${monthLabel(activeMonth)}` : 'Em aberto'}
                          <span className="num ml-1.5 text-sm font-semibold text-foreground">{formatBRL(spent)}</span>
                        </span>
                        <span className="num text-muted">
                          Disponível <span className="font-semibold text-foreground">{formatBRL(available)}</span>
                        </span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={spentPct}
                        aria-label={`${spentPct}% do limite usado`}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${spentPct}%`, backgroundColor: spentPct >= 90 ? '#f43f5e' : card.color }}
                        />
                      </div>
                      <p className="num mt-1 text-[11px] text-muted">
                        {spentPct}% de {formatBRL(card.creditLimit)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => openEdit(card)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
                      aria-label={`Editar ${card.name}`}
                      title="Editar"
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCard(card)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      aria-label={`Excluir ${card.name}`}
                      title="Excluir"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <Button
                      variant={isOpen ? 'subtle' : 'secondary'}
                      size="sm"
                      onClick={() => toggleExpand(card.id)}
                      aria-expanded={isOpen}
                    >
                      Faturas
                      <ChevronDown aria-hidden="true" weight="bold" className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </Button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-border">
                    <div
                      role="tablist"
                      aria-label={`Faturas de ${card.name}`}
                      className="flex gap-1 overflow-x-auto border-b border-border bg-surface-2/50 px-2 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {cardStatements.map((s) => {
                        const isSel = activeMonth === s.monthKey
                        const overdue = isOverdue(s)
                        return (
                          <button
                            key={s.id}
                            type="button"
                            role="tab"
                            aria-selected={isSel}
                            onClick={() => changeMonth(card.id, s.monthKey)}
                            className={`relative flex min-w-[120px] shrink-0 flex-col items-start gap-0.5 rounded-t-lg px-3 pb-2.5 pt-2 text-left transition ${
                              isSel ? 'bg-surface shadow-card' : 'hover:bg-surface/60'
                            }`}
                          >
                            {isSel && (
                              <span
                                aria-hidden="true"
                                className="absolute inset-x-3 bottom-0 h-0.5 rounded-full"
                                style={{ backgroundColor: card.color }}
                              />
                            )}
                            <span className="flex items-center gap-1.5 text-xs font-semibold capitalize text-foreground">
                              {monthLabel(s.monthKey)}
                              {s.status === 'PAID' ? (
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Paga" />
                              ) : overdue ? (
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" title="Vencida" />
                              ) : null}
                            </span>
                            <span className={`num text-[11px] ${isSel ? 'font-semibold text-foreground' : 'text-muted'}`}>
                              {formatBRL(s.totalAmount)}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="p-4 sm:p-5">
                      {(() => {
                        const ms = cardStatements.find((s) => s.monthKey === activeMonth)
                        if (!ms) return null
                        const paid = ms.status === 'PAID'
                        const overdue = isOverdue(ms)
                        const canPay = canPayStatement(ms)
                        return (
                          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border bg-surface-2/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                              <div>
                                <p className="text-xs text-muted">Total da fatura</p>
                                <p className="num text-xl font-semibold tracking-tight text-foreground">
                                  {formatBRL(ms.totalAmount)}
                                </p>
                              </div>
                              <div className="h-9 w-px bg-border" aria-hidden="true" />
                              <div>
                                <p className="text-xs text-muted">{overdue ? 'Venceu em' : 'Vencimento'}</p>
                                <p className={`num text-sm font-semibold ${overdue ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                                  {formatDDMMYYYY(ms.dueDate)}
                                </p>
                              </div>
                              <div className="ml-1">
                                {paid ? (
                                  <Badge tone="success" dot>Paga</Badge>
                                ) : overdue ? (
                                  <Badge tone="danger" dot>Vencida</Badge>
                                ) : (
                                  <Badge tone="neutral">Em aberto</Badge>
                                )}
                              </div>
                            </div>
                            <Button
                              disabled={paid || !canPay}
                              onClick={() => openPay(ms)}
                              title={
                                canPay && !paid
                                  ? 'Marcar fatura como paga'
                                  : 'Disponível para faturas abertas, com valor, a partir de 7 dias antes do vencimento'
                              }
                            >
                              <Check aria-hidden="true" weight="bold" className="h-4 w-4" />
                              {paid ? 'Fatura paga' : 'Marcar como paga'}
                            </Button>
                          </div>
                        )
                      })()}

                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {activeMonth ? 'Compras da fatura' : 'Faturas'}
                          {activeMonth && tx.length > 0 && <span className="num ml-2 font-normal text-muted">{tx.length}</span>}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setImportCardId(card.id)
                              setImportCategory('')
                              setImportOpen(true)
                            }}
                          >
                            <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                            Importar CSV/OFX
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => printStatementPdf(card, activeMonth, tx)}
                            disabled={!activeMonth || tx.length === 0}
                            title={activeMonth ? 'Exportar esta fatura em PDF' : 'Selecione um mês para exportar a fatura'}
                          >
                            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                            PDF
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setAddCardId(card.id)
                              setAddDesc('')
                              setAddAmount('')
                              setAddDate(todayLocalISO())
                              setAddCategory('')
                              setAddInstallments('')
                              setAddOpen(true)
                            }}
                          >
                            <Plus aria-hidden="true" weight="bold" className="h-3.5 w-3.5" />
                            Compra avulsa
                          </Button>
                        </div>
                      </div>

                      {!activeMonth ? (
                        <EmptyState
                          className="py-8"
                          icon={<Receipt />}
                          title="Escolha uma fatura"
                          description="Selecione um mês nas abas acima para ver as compras."
                        />
                      ) : tx.length === 0 ? (
                        <EmptyState
                          className="py-8"
                          icon={<Receipt />}
                          title="Nenhuma compra nesta fatura"
                          description="Adicione uma compra avulsa ou importe o extrato do cartão."
                        />
                      ) : (
                        <ul className="divide-y divide-border rounded-xl border border-border">
                          {tx.map((t) => {
                            const isIncome = t.transactionType === 'INCOME'
                            const color = t.categoryColor
                            return (
                              <li key={t.id} className="group flex items-center gap-3 px-3 py-2.5 text-sm sm:px-4">
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${color ? '' : 'bg-surface-2 text-muted'}`}
                                  style={color ? { backgroundColor: `${color}1f`, color } : undefined}
                                >
                                  <CategoryIcon icon={t.categoryIcon ?? undefined} className="h-4 w-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium text-foreground">
                                    {t.description}
                                    {t.installmentCurrent && t.installmentTotal ? (
                                      <span className="num ml-2 text-xs font-normal text-muted">
                                        {t.installmentCurrent}/{t.installmentTotal}
                                      </span>
                                    ) : null}
                                  </p>
                                  <p className="truncate text-xs text-muted">
                                    {formatDDMMYYYY(t.date.slice(0, 10))}
                                    {t.categoryName ? ` · ${t.categoryName}` : ''}
                                    {isIncome ? ' · estorno' : ''}
                                  </p>
                                </div>
                                <span
                                  className={`num shrink-0 font-semibold ${
                                    isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
                                  }`}
                                >
                                  {isIncome ? '+' : '−'} {formatBRL(t.amount)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openEditTx(t)}
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                                  aria-label={`Editar ${t.description}`}
                                  title="Editar compra"
                                >
                                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar cartão' : 'Novo cartão'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">
              Nome <span className="text-rose-500">*</span>
            </label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Nubank, Itaú..."
              required
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Limite (R$) <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={form.creditLimit} onChange={(v) => setForm({ ...form, creditLimit: v })} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Final (últimos 4)
              </label>
              <input
                value={form.last4}
                onChange={(e) => setForm({ ...form, last4: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                placeholder="0000"
                maxLength={4}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Dia de fechamento <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={28}
                value={form.closingDay}
                onChange={(e) => setForm({ ...form, closingDay: e.target.value })}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Dia de vencimento <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={28}
                value={form.dueDay}
                onChange={(e) => setForm({ ...form, dueDay: e.target.value })}
                required
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">Cor</label>
            <ColorPicker value={form.color} onChange={(c) => setForm({ ...form, color: c })} />
          </div>

          {formError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:opacity-60"
          >
            {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {editing ? 'Salvar alterações' : 'Criar cartão'}
          </button>
        </form>
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Adicionar compra no cartão">
        <form onSubmit={handleAddPurchase} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">
              Descrição <span className="text-rose-500">*</span>
            </label>
            <input
              value={addDesc}
              onChange={(e) => setAddDesc(e.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Valor (R$) <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={addAmount} onChange={setAddAmount} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Data <span className="text-rose-500">*</span>
              </label>
              <DatePicker value={addDate} onChange={setAddDate} required />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">Categoria</label>
            <Select
              value={addCategory}
              onChange={setAddCategory}
              options={[{ value: '', label: 'Sem categoria' }, ...categoryOptions]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">
              Número de parcelas <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={addInstallments}
              onChange={(e) => setAddInstallments(e.target.value.replace(/\D/g, '').slice(0, 2))}
              placeholder="1"
              required
              className={inputClass}
            />
            {addInstallments === '1' && (
              <p className="mt-1.5 text-xs font-medium text-brand-600 dark:text-brand-400">à vista</p>
            )}
          </div>
          <button
            type="submit"
            disabled={addSaving}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:opacity-60"
          >
            {addSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            Adicionar compra
          </button>
        </form>
      </Modal>

      <Modal open={!!editTx} onClose={() => setEditTx(null)} title="Editar compra">
        <form onSubmit={handleEditTx} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">
              Descrição <span className="text-rose-500">*</span>
            </label>
            <input
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Valor (R$) <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={editAmount} onChange={setEditAmount} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Data <span className="text-rose-500">*</span>
              </label>
              <DatePicker value={editDate} onChange={setEditDate} required />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">Categoria</label>
            <Select
              value={editCategory}
              onChange={setEditCategory}
              options={[{ value: '', label: 'Sem categoria' }, ...categoryOptions]}
            />
          </div>
          <button
            type="submit"
            disabled={editSaving}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:opacity-60"
          >
            {editSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            Salvar alterações
          </button>
        </form>
      </Modal>

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Importar fatura (CSV/OFX)">
        {parsedPreview ? (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">Categoria padrão</label>
              <Select
                value={importCategory}
                onChange={setImportCategory}
                options={[{ value: '', label: 'Sem categoria' }, ...categoryOptions]}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/50">
              <span className="text-muted">
                Marque o que deve ser <strong>abatido da fatura</strong>. Saídas somam ao total e
                entradas subtraem. Desmarcado é registrado como entrada sem vínculo com a fatura.
              </span>
              <button
                type="button"
                onClick={toggleAllPreview}
                className="shrink-0 rounded-md border border-slate-300 px-2 py-1 font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                {parsedPreview.length > 0 && previewSelected.size === parsedPreview.length
                  ? 'Desmarcar todas'
                  : 'Marcar todas'}
              </button>
            </div>
            <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-700/50 dark:border-slate-700">
              {parsedPreview.map((t, i) => {
                const selected = previewSelected.has(i)
                return (
                  <label
                    key={i}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-900/40"
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => togglePreview(i)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 accent-brand-600"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {t.description}
                      </p>
                      <p className="text-xs text-muted">{formatDDMMYYYY(t.date)}</p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-semibold ${
                        t.type === 'EXPENSE'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {t.type === 'EXPENSE' ? '-' : '+'} {formatBRL(t.amountCents)}
                    </span>
                  </label>
                )
              })}
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => { setParsedPreview(null); setPreviewSelected(new Set()) }}
                disabled={importSaving}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground shadow-card transition hover:border-border-strong hover:bg-surface-2"
              >
                Trocar arquivo
              </button>
              <button
                type="button"
                onClick={confirmImport}
                disabled={importSaving}
                className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                {importSaving ? (
                  <><LoaderCircle className="h-4 w-4 animate-spin" /> Importando...</>
                ) : (
                  <>Importar {previewSelected.size} de {parsedPreview.length} na fatura</>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">Categoria padrão</label>
              <Select
                value={importCategory}
                onChange={setImportCategory}
                options={[{ value: '', label: 'Sem categoria' }, ...categoryOptions]}
              />
            </div>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-muted transition hover:border-brand-500 hover:bg-brand-50 dark:border-slate-600 dark:bg-slate-900/50 dark:hover:border-brand-500">
              <Upload className="h-8 w-8" />
              <span className="text-sm font-medium">Selecione o extrato (CSV ou OFX)</span>
              <span className="text-xs">Importado direto do seu banco/cartão</span>
              <input
                type="file"
                accept=".csv,.ofx,.qfx,text/csv"
                className="hidden"
                disabled={importSaving}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) handleImportFile(f)
                }}
              />
            </label>
            {importSaving && (
              <p className="flex items-center gap-2 text-sm text-muted">
                <LoaderCircle className="h-4 w-4 animate-spin" /> Importando...
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!payStmt} onClose={() => setPayStmt(null)} title="Pagar fatura">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            confirmPay()
          }}
        >
          {payStmt && (
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Fatura {monthLabel(payStmt.monthKey)} · {formatBRL(payStmt.totalAmount)}
            </p>
          )}
          <div>
            <label htmlFor="pay-account" className="mb-1.5 block text-[13px] font-medium text-foreground">
              Conta para débito <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
            </label>
            <Select
              id="pay-account"
              value={payAccId}
              onChange={setPayAccId}
              required
              placeholder="Selecione a conta..."
              options={accounts.map((a) => ({ value: a.id, label: a.name }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPayStmt(null)}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground shadow-card transition hover:bg-surface-2"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!payAccId || paySaving}
              className="inline-flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-60"
            >
              {paySaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
              Confirmar pagamento
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirmCard}
        title="Excluir cartão"
        message={`Tem certeza que deseja excluir "${confirmCard?.name}"? As compras vinculadas deixarão de estar no cartão.`}
        confirmLabel="Excluir"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmCard(null)}
      />
    </div>
  )
}
