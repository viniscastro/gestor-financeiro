'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Check, CreditCard, LoaderCircle, Receipt } from '@/components/icons'
import { Card, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatBRL } from '@/lib/format'
import type { AccountDto } from '@/lib/types'
import Modal from '@/components/modal'
import Select from '@/components/select'

export type UpcomingBillDto = {
  id: string
  description: string
  amountCents: number
  days: number
  kind?: 'BILL' | 'CARD'
}

export default function UpcomingBills({ bills, className }: { bills: UpcomingBillDto[]; className?: string }) {
  const router = useRouter()
  const [accounts, setAccounts] = useState<AccountDto[]>([])
  const [payingId, setPayingId] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [cardBill, setCardBill] = useState<UpcomingBillDto | null>(null)
  const [accId, setAccId] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/accounts', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: AccountDto[]) => {
        if (!cancelled) setAccounts(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  async function handlePay(bill: UpcomingBillDto) {
    if (bill.kind === 'CARD') {
      setAccId(accounts[0]?.id ?? '')
      setCardBill(bill)
      return
    }
    setPayingId(bill.id)
    try {
      const res = await fetch('/api/bills/mark-paid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruleId: bill.id }),
      })
      if (res.ok) {
        setDone((prev) => new Set(prev).add(bill.id))
        router.refresh()
      }
    } finally {
      setPayingId(null)
    }
  }

  async function confirmCardPay() {
    if (!cardBill || !accId) return
    setSaving(true)
    try {
      const res = await fetch('/api/bills/statement-paid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statementId: cardBill.id, accountId: accId }),
      })
      if (res.ok) {
        setDone((prev) => new Set(prev).add(cardBill.id))
        setCardBill(null)
        router.refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  if (bills.length === 0) return null

  const sorted = [...bills].sort((x, y) => x.days - y.days)

  return (
    <Card className={className}>
      <CardHeader
        title="Contas a vencer"
        description="Próximos 7 dias e vencidas"
        action={
          <Link
            href="/recurring"
            className="text-xs font-semibold text-brand-600 transition hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Gerenciar
          </Link>
        }
      />
      <ul className="mt-3 divide-y divide-border px-2 pb-2">
        {sorted.map((b) => {
          const isPaid = done.has(b.id)
          const KindIcon = b.kind === 'CARD' ? CreditCard : Receipt
          const due =
            b.days < 0
              ? { text: `Venceu há ${-b.days} ${b.days === -1 ? 'dia' : 'dias'}`, tone: 'danger' as const }
              : b.days === 0
                ? { text: 'Vence hoje', tone: 'warning' as const }
                : b.days === 1
                  ? { text: 'Vence amanhã', tone: 'warning' as const }
                  : { text: `Em ${b.days} dias`, tone: 'neutral' as const }
          return (
            <li key={b.id} className="flex items-center gap-3 px-3 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
                <KindIcon aria-hidden="true" className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{b.description}</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <Badge tone={due.tone} dot={due.tone !== 'neutral'}>{due.text}</Badge>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="num text-sm font-semibold text-foreground">{formatBRL(b.amountCents)}</span>
                <button
                  type="button"
                  onClick={() => handlePay(b)}
                  disabled={payingId === b.id || isPaid}
                  className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-brand-300 dark:ring-brand-500/30 dark:hover:bg-brand-500/10"
                  title="Marcar como paga"
                >
                  {payingId === b.id ? (
                    <LoaderCircle aria-hidden="true" className="h-3 w-3 animate-spin" />
                  ) : isPaid ? (
                    <>
                      <Check aria-hidden="true" weight="bold" className="h-3 w-3" />
                      Paga
                    </>
                  ) : (
                    'Marcar paga'
                  )}
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <Modal open={!!cardBill} onClose={() => setCardBill(null)} title="Pagar fatura">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            confirmCardPay()
          }}
        >
          {cardBill && (
            <p className="text-sm text-muted">
              {cardBill.description} · <span className="num font-semibold text-foreground">{formatBRL(cardBill.amountCents)}</span>
            </p>
          )}
          <div>
            <label htmlFor="pay-account" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Conta para débito <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
            </label>
            <Select
              id="pay-account"
              value={accId}
              onChange={setAccId}
              required
              placeholder="Selecione a conta..."
              options={accounts.map((a) => ({ value: a.id, label: a.name }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCardBill(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!accId} loading={saving}>
              Confirmar pagamento
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
