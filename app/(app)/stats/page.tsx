import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import StatisticsCharts, { StatsExportButton } from '@/components/statistics-charts'
import { PageHeader } from '@/components/ui/page-header'
import CategoryComparison from '@/components/category-comparison'

export const metadata: Metadata = {
  title: 'Estatísticas | Gestor Financeiro',
}

export const dynamic = 'force-dynamic'

export default async function StatsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  const userId = session.user.id

  const [transactions, categories] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      include: { category: { select: { id: true, name: true, color: true } } },
    }),
    prisma.category.findMany({
      where: { userId },
      select: { id: true, name: true, color: true, type: true },
    }),
  ])

  const now = new Date()
  const months: { key: string; label: string; income: number; expense: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    months.push({
      key,
      label: d.toLocaleDateString('pt-BR', { month: 'short' }),
      income: 0,
      expense: 0,
    })
  }

  const expenseByCategory = new Map<string, number>()

  for (const t of transactions) {
    if (t.transferGroupId) continue
    const key = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, '0')}`
    const month = months.find((m) => m.key === key)
    if (month) {
      if (t.transactionType === 'INCOME') month.income += t.amount
      else month.expense += t.amount
    }
    if (t.transactionType === 'EXPENSE' && t.categoryId) {
      expenseByCategory.set(t.categoryId, (expenseByCategory.get(t.categoryId) ?? 0) + t.amount)
    }
  }

  const categoryMeta = new Map(categories.map((c) => [c.id, c]))

  const byCategory = Array.from(expenseByCategory.entries())
    .map(([categoryId, amount]) => {
      const meta = categoryMeta.get(categoryId)
      return {
        category: categoryId,
        label: meta?.name ?? 'Sem categoria',
        color: meta?.color ?? '#78716c',
        amount,
      }
    })
    .sort((a, b) => b.amount - a.amount)

  const totalExpense = byCategory.reduce((sum, c) => sum + c.amount, 0)

  const monthly = months.map(({ label, income, expense }) => ({ label, income, expense }))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estatísticas"
        description="Para onde vai o seu dinheiro nos últimos 6 meses"
        actions={<StatsExportButton monthly={monthly} byCategory={byCategory} totalExpense={totalExpense} />}
      />

      <StatisticsCharts monthly={monthly} byCategory={byCategory} totalExpense={totalExpense} />

      <CategoryComparison />
    </div>
  )
}
