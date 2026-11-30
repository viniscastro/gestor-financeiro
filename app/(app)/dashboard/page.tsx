import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowLeftRight, PieChart, Plus, Target, Wallet } from '@/components/icons'
import Link from 'next/link'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatBRL, formatDate } from '@/lib/format'
import { getUpcomingBills } from '@/lib/recurring'
import { getUpcomingCreditCardStatements } from '@/lib/cards'
import { materializeGoalContributions } from '@/lib/goal'
import DashboardCards, { type StatCardData } from '@/components/dashboard-cards'
import DashboardCardEditor, { type DashboardCardId } from '@/components/dashboard-card-editor'
import MonthlyTrendChart from '@/components/monthly-trend-chart'
import UpcomingBills from '@/components/upcoming-bills'
import BalanceHero from '@/components/balance-hero'
import CategoryIcon from '@/components/category-icon'
import DashboardCustomizeButton from '@/components/dashboard-customize-button'
import { PageHeader } from '@/components/ui/page-header'
import { Card, CardHeader } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { buttonClass } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Dashboard | Gestor Financeiro',
}

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  const userId = session.user.id

  await materializeGoalContributions(userId)

  const [accounts, transactions, recent, budgets, goals, recurringRules, topCategories, user] = await Promise.all([
    prisma.account.findMany({
      where: { userId },
      include: {
        transactions: { select: { transactionType: true, amount: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.transaction.findMany({
      where: { userId },
      select: {
        id: true,
        transactionType: true,
        amount: true,
        date: true,
        categoryId: true,
        transferGroupId: true,
        accountId: true,
      },
    }),
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 5,
      include: {
        account: { select: { name: true, color: true } },
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
    }),
    prisma.budget.findMany({
      where: { userId },
      include: { category: { select: { id: true, name: true, color: true } } },
    }),
    prisma.savingsGoal.findMany({
      where: { userId },
      select: { currentAmount: true },
    }),
    prisma.recurringRule.findMany({
      where: { userId, active: true },
      select: { amountCents: true, type: true },
    }),
    prisma.category.findMany({
      where: { userId },
      select: { id: true, name: true, color: true, icon: true },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { dashboardCards: true },
    }),
  ])

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const totalBalance = accounts.reduce(
    (sum, a) =>
      sum +
      a.initialBalance +
      a.transactions.reduce((s, t) => {
        return t.transactionType === 'INCOME' ? s + t.amount : s - t.amount
      }, 0),
    0
  )

  let monthIncome = 0
  let monthExpense = 0
  for (const t of transactions) {
    if (t.transferGroupId) continue
    if (t.date >= startOfMonth) {
      if (t.transactionType === 'INCOME') monthIncome += t.amount
      else monthExpense += t.amount
    }
  }

  const spentByCategory = new Map<string, number>()
  const monthTxns = transactions.filter((t) => t.date >= startOfMonth && !t.transferGroupId)
  for (const t of monthTxns) {
    if (t.transactionType !== 'EXPENSE' || !t.categoryId) continue
    const category = budgets.find((b) => b.categoryId === t.categoryId)
    if (category) {
      spentByCategory.set(t.categoryId, (spentByCategory.get(t.categoryId) ?? 0) + t.amount)
    }
  }
  const overBudget = budgets
    .map((b) => ({
      id: b.id,
      name: b.category.name,
      color: b.category.color,
      amountCents: b.amountCents,
      spent: spentByCategory.get(b.categoryId) ?? 0,
    }))
    .filter((b) => b.spent > b.amountCents)

  const upcoming = await getUpcomingBills(userId)
  const upcomingDue = upcoming.filter((b) => b.days <= 7)
  const cardUpcoming = await getUpcomingCreditCardStatements(userId, 7)

  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0)

  const monthlyRecurring = recurringRules
    .filter((r) => r.type !== null)
    .reduce((sum, r) => {
      if (r.type === 'INCOME') return sum + r.amountCents
      return sum - r.amountCents
    }, 0)

  const expenseByCategory = new Map<string, number>()
  for (const t of transactions) {
    if (t.transferGroupId || t.transactionType !== 'EXPENSE' || !t.categoryId) continue
    if (t.date >= startOfMonth) {
      expenseByCategory.set(t.categoryId, (expenseByCategory.get(t.categoryId) ?? 0) + t.amount)
    }
  }
  const topCats = topCategories
    .map((c) => ({ ...c, spent: expenseByCategory.get(c.id) ?? 0 }))
    .filter((c) => c.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5)

  const monthFlow = monthIncome - monthExpense

  const nextBill = upcoming[0]

  const cards: StatCardData[] = [
    {
      id: 'entradas',
      label: 'Entradas no mês',
      value: formatBRL(monthIncome),
      tone: 'success',
    },
    {
      id: 'saidas',
      label: 'Saídas no mês',
      value: formatBRL(monthExpense),
      tone: 'danger',
    },
    {
      id: 'fluxo',
      label: 'Fluxo do mês',
      value: formatBRL(monthFlow),
      tone: monthFlow >= 0 ? 'success' : 'danger',
      valueTone: monthFlow >= 0 ? 'positive' : 'negative',
      hint: monthFlow >= 0 ? 'Você está no azul' : 'Saídas acima das entradas',
    },
    {
      id: 'guardado',
      label: 'Guardado em metas',
      value: formatBRL(totalSaved),
      tone: 'brand',
      hint: goals.length === 1 ? '1 meta' : `${goals.length} metas`,
    },
    {
      id: 'recorrentes',
      label: 'Recorrentes (mês)',
      value: formatBRL(Math.abs(monthlyRecurring)),
      tone: 'info',
      hint: monthlyRecurring >= 0 ? 'Saldo líquido positivo' : 'Saldo líquido negativo',
    },
    {
      id: 'proximo-vencimento',
      label: 'Próximo vencimento',
      value: nextBill ? formatBRL(nextBill.amountCents) : '—',
      tone: 'warning',
      hint: nextBill
        ? `${nextBill.description} · ${nextBill.days === 0 ? 'hoje' : nextBill.days === 1 ? 'amanhã' : `em ${nextBill.days} dias`}`
        : 'Nada pendente',
    },
    {
      id: 'orcamento',
      label: 'Orçamentos',
      value: overBudget.length === 0 ? 'Em dia' : `${overBudget.length} estourado${overBudget.length > 1 ? 's' : ''}`,
      tone: overBudget.length > 0 ? 'danger' : 'success',
      valueTone: overBudget.length > 0 ? 'negative' : 'default',
      hint: budgets.length === 0 ? 'Nenhum orçamento definido' : `${budgets.length} acompanhado${budgets.length > 1 ? 's' : ''}`,
    },
  ]

  const parsedCards: DashboardCardId[] | null = (() => {
    try {
      if (user?.dashboardCards) {
        const parsed = JSON.parse(user.dashboardCards)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {}
    return null
  })()

  const now = new Date()
  const monthlyMonths: { key: string; label: string; end: Date; income: number; expense: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    monthlyMonths.push({
      key,
      label: d.toLocaleDateString('pt-BR', { month: 'short' }),
      end: new Date(d.getFullYear(), d.getMonth() + 1, 1),
      income: 0,
      expense: 0,
    })
  }
  for (const t of transactions) {
    if (t.transferGroupId) continue
    const key = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, '0')}`
    const month = monthlyMonths.find((m) => m.key === key)
    if (month) {
      if (t.transactionType === 'INCOME') month.income += t.amount
      else month.expense += t.amount
    }
  }
  const monthlyTrend = monthlyMonths.map(({ label, income, expense }) => ({ label, income, expense }))

  // Saldo das contas no fim de cada mês: parte do saldo atual e desfaz as
  // movimentações de conta (não de cartão) posteriores ao fim daquele mês.
  function balanceAt(end: Date) {
    let after = 0
    for (const t of transactions) {
      if (!t.accountId || t.date < end) continue
      after += t.transactionType === 'INCOME' ? t.amount : -t.amount
    }
    return totalBalance - after
  }
  const balanceHistory = monthlyMonths.map((m, i) => ({
    label: m.end.getTime() > now.getTime() || i === monthlyMonths.length - 1 ? 'hoje' : m.label,
    value: i === monthlyMonths.length - 1 ? totalBalance : balanceAt(m.end),
  }))
  const previousBalance = balanceAt(new Date(now.getFullYear(), now.getMonth(), 1))

  const firstName = session.user.name?.split(' ')[0]
  const todayRaw = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const todayLabel = todayRaw.charAt(0).toUpperCase() + todayRaw.slice(1)

  const accountBalances = accounts.map((account) => ({
    id: account.id,
    name: account.name,
    color: account.color,
    balance:
      account.initialBalance +
      account.transactions.reduce((s, t) => (t.transactionType === 'INCOME' ? s + t.amount : s - t.amount), 0),
  }))

  const bills = [
    ...upcomingDue.map((b) => ({
      id: b.id,
      description: b.description,
      amountCents: b.amountCents,
      days: b.days,
      kind: 'BILL' as const,
    })),
    ...cardUpcoming.map((s) => ({
      id: s.id,
      description: `Fatura ${s.cardName}`,
      amountCents: s.totalAmount,
      days: s.days,
      kind: 'CARD' as const,
    })),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={todayLabel}
        title={firstName ? `Olá, ${firstName}` : 'Olá'}
        description="Aqui está o resumo das suas finanças."
        actions={
          <>
            <DashboardCustomizeButton />
            <Link href="/transactions" className={buttonClass({ size: 'md' })}>
              <Plus aria-hidden="true" weight="bold" className="h-4 w-4" />
              Nova transação
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BalanceHero
            balance={totalBalance}
            previous={previousBalance}
            history={balanceHistory}
            monthIncome={monthIncome}
            monthExpense={monthExpense}
          />
        </div>

        <Card className="flex flex-col">
          <CardHeader
            title="Suas contas"
            description={`${accounts.length} ${accounts.length === 1 ? 'conta' : 'contas'}`}
            action={
              <Link
                href="/accounts"
                className="text-xs font-semibold text-brand-600 transition hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
              >
                Ver todas
              </Link>
            }
          />
          {accountBalances.length === 0 ? (
            <EmptyState
              icon={<Wallet />}
              title="Nenhuma conta"
              description="Cadastre uma conta para começar."
              action={
                <Link href="/accounts" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
                  Adicionar conta
                </Link>
              }
            />
          ) : (
            <ul className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3 lg:max-h-[232px]">
              {accountBalances.map((a) => (
                <li key={a.id}>
                  <Link
                    href="/accounts"
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-surface-2"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
                      style={{ backgroundColor: a.color }}
                    >
                      <Wallet aria-hidden="true" weight="fill" className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{a.name}</span>
                    <span
                      className={`num shrink-0 text-sm font-semibold ${
                        a.balance < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
                      }`}
                    >
                      {formatBRL(a.balance)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <DashboardCards cards={cards} initialCards={parsedCards} />
      <DashboardCardEditor />

      <div className="grid gap-4 lg:grid-cols-3">
        <MonthlyTrendChart data={monthlyTrend} className="lg:col-span-2" />

        <Card>
          <CardHeader title="Onde você mais gastou" description="Top categorias do mês" />
          {topCats.length === 0 ? (
            <EmptyState icon={<PieChart />} title="Sem despesas no mês" description="Suas principais categorias aparecem aqui." />
          ) : (
            <ul className="space-y-4 p-5">
              {topCats.map((c) => {
                const pct = monthExpense > 0 ? Math.round((c.spent / monthExpense) * 100) : 0
                return (
                  <li key={c.id}>
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${c.color}1f`, color: c.color }}
                      >
                        <CategoryIcon icon={c.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium text-foreground">{c.name}</span>
                          <span className="num shrink-0 text-sm font-semibold text-foreground">{formatBRL(c.spent)}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: c.color }} />
                          </div>
                          <span className="num w-9 shrink-0 text-right text-xs text-muted">{pct}%</span>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className={bills.length > 0 || overBudget.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <CardHeader
            title="Transações recentes"
            description="Últimas movimentações"
            action={
              <Link
                href="/transactions"
                className="text-xs font-semibold text-brand-600 transition hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
              >
                Ver todas
              </Link>
            }
          />
          {recent.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight />}
              title="Nenhuma transação ainda"
              description="Registre sua primeira entrada ou saída."
              action={
                <Link href="/transactions" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
                  Ir para transações
                </Link>
              }
            />
          ) : (
            <ul className="mt-2 divide-y divide-border px-2 pb-2">
              {recent.map((t) => {
                const isIncome = t.transactionType === 'INCOME'
                const isTransfer = Boolean(t.transferGroupId && !t.category)
                const color = t.category?.color
                return (
                  <li key={t.id} className="flex items-center gap-3 px-3 py-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        color ? '' : isTransfer ? 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400' : 'bg-surface-2 text-muted'
                      }`}
                      style={color ? { backgroundColor: `${color}1f`, color } : undefined}
                    >
                      {isTransfer ? (
                        <ArrowLeftRight aria-hidden="true" className="h-[18px] w-[18px]" />
                      ) : (
                        <CategoryIcon icon={t.category?.icon} className="h-[18px] w-[18px]" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{t.description}</p>
                      <p className="truncate text-xs text-muted">
                        {t.category?.name ?? (isTransfer ? 'Transferência' : 'Sem categoria')}
                        {t.account?.name ? ` · ${t.account.name}` : ''} · {formatDate(t.date)}
                      </p>
                    </div>
                    <p
                      className={`num shrink-0 text-sm font-semibold ${
                        isTransfer
                          ? 'text-foreground'
                          : isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-foreground'
                      }`}
                    >
                      {isIncome ? '+' : '−'} {formatBRL(t.amount)}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {(bills.length > 0 || overBudget.length > 0) && (
          <div className="space-y-4">
            {bills.length > 0 && <UpcomingBills bills={bills} />}

            {overBudget.length > 0 && (
              <Card>
                <CardHeader
                  title="Orçamentos estourados"
                  description="Categorias acima do limite no mês"
                  icon={<Target aria-hidden="true" className="h-4 w-4 text-rose-500" />}
                />
                <ul className="space-y-3 p-5">
                  {overBudget.map((b) => {
                    const over = Math.round(((b.spent - b.amountCents) / b.amountCents) * 100)
                    return (
                      <li key={b.id} className="flex items-center gap-3 text-sm">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: b.color }} />
                        <span className="min-w-0 flex-1 truncate font-medium text-foreground">{b.name}</span>
                        <span className="num shrink-0 text-xs text-muted">
                          {formatBRL(b.spent)} / {formatBRL(b.amountCents)}
                        </span>
                        <Badge tone="danger">+{over}%</Badge>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
