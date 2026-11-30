import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import AdminNotify from '@/components/admin-notify'
import AdminUsers from '@/components/admin-users'
import { prisma } from '@/lib/prisma'
import { Users, BarChart3, Send, Download } from '@/components/icons'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = {
  title: 'Admin | Gestor Financeiro',
}

export const dynamic = 'force-dynamic'

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000)
}

function startOfCurrentMonth() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1)
}


const METRIC_TONES = {
  info: 'bg-sky-50 text-sky-600 ring-sky-100 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-500/20',
  brand: 'bg-brand-50 text-brand-600 ring-brand-100 dark:bg-brand-500/12 dark:text-brand-300 dark:ring-brand-500/25',
  warning: 'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
  success: 'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20',
} as const

export default async function AdminPage() {
  const session = await auth()
  if (!session?.user?.id) {
    redirect('/dashboard')
  }

  const adminUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  })
  if (adminUser?.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const [totalUsers, totalTransactions, totalAccounts, totalCategories, newUsers7d, newUsers30d, activeUsersMonth, txLast7d] = await Promise.all([
    prisma.user.count(),
    prisma.transaction.count(),
    prisma.account.count(),
    prisma.category.count(),
    prisma.user.count({ where: { createdAt: { gte: daysAgo(7) } } }),
    prisma.user.count({ where: { createdAt: { gte: daysAgo(30) } } }),
    prisma.transaction.findMany({ where: { date: { gte: startOfCurrentMonth() } }, select: { userId: true }, distinct: ['userId'] }).then((txs) => txs.length),
    prisma.transaction.count({ where: { createdAt: { gte: daysAgo(7) } } }),
  ])

  const metrics = [
    { label: 'Usuários', value: totalUsers, icon: Users, tone: 'info' as const },
    { label: 'Novos (7d)', value: newUsers7d, icon: Users, tone: 'info' as const },
    { label: 'Novos (30d)', value: newUsers30d, icon: Users, tone: 'info' as const },
    { label: 'Ativos (mês)', value: activeUsersMonth, icon: Users, tone: 'brand' as const },
    { label: 'Transações', value: totalTransactions, icon: BarChart3, tone: 'brand' as const },
    { label: 'Tx (7d)', value: txLast7d, icon: BarChart3, tone: 'brand' as const },
    { label: 'Contas', value: totalAccounts, icon: BarChart3, tone: 'warning' as const },
    { label: 'Categorias', value: totalCategories, icon: BarChart3, tone: 'warning' as const },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title="Administração"
        description="Métricas do sistema, usuários, notificações e backup"
      />

      <section>
        <h2 className="mb-4 text-base font-semibold text-foreground">Métricas</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className="surface p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-muted sm:text-[13px]">{m.label}</p>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${METRIC_TONES[m.tone]}`}>
                  <m.icon aria-hidden="true" className="h-[18px] w-[18px]" />
                </span>
              </div>
              <p className="num mt-3 text-2xl font-semibold tracking-tight text-foreground">{m.value.toLocaleString('pt-BR')}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-muted">
            <Users aria-hidden="true" className="h-4 w-4" />
          </span>
          Gerenciar Usuários
        </h2>
        <AdminUsers />
      </section>

      <section>
        <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-muted">
            <Send aria-hidden="true" className="h-4 w-4" />
          </span>
          Notificações
        </h2>
        <AdminNotify />
      </section>

      <section>
        <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-muted">
            <Download aria-hidden="true" className="h-4 w-4" />
          </span>
          Backup
        </h2>
        <div className="surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            Baixe um arquivo JSON com todos os dados do sistema. Ele inclui e-mails e hashes de senha: guarde-o em local seguro.
          </p>
          <a
            href="/api/backup"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Baixar backup
          </a>
        </div>
      </section>
    </div>
  )
}
