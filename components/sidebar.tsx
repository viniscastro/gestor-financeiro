'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
  ArrowLeftRight,
  Building2,
  Calculator,
  ChevronRight,
  CreditCard,
  LayoutGrid,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  PieChart,
  Repeat,
  Send,
  Target,
  Wallet,
  X,
} from '@/components/icons'
import Avatar from '@/components/avatar'
import HeaderActions from '@/components/header-actions'
import Logo from '@/components/logo'

type SessionUser = {
  id: string
  name?: string | null
  email?: string | null
  image?: string | null
  theme?: string | null
  role?: string | null
}

type NavItem = { href: string; label: string; icon: React.ElementType }

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Visão geral',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/stats', label: 'Estatísticas', icon: PieChart },
    ],
  },
  {
    label: 'Movimentação',
    items: [
      { href: '/transactions', label: 'Transações', icon: ArrowLeftRight },
      { href: '/cards', label: 'Cartões', icon: CreditCard },
      { href: '/recurring', label: 'Recorrentes', icon: Repeat },
    ],
  },
  {
    label: 'Planejamento',
    items: [
      { href: '/budgets', label: 'Orçamentos', icon: Calculator },
      { href: '/goals', label: 'Metas', icon: Target },
    ],
  },
  {
    label: 'Cadastros',
    items: [
      { href: '/accounts', label: 'Contas', icon: Wallet },
      { href: '/categories', label: 'Categorias', icon: LayoutGrid },
      { href: '/account-types', label: 'Tipos de conta', icon: Building2 },
    ],
  },
]

const ADMIN_GROUP = {
  label: 'Administração',
  items: [{ href: '/admin', label: 'Administração', icon: Send }],
}

const EXTRA_TITLES: Record<string, { group: string; label: string }> = {
  '/account': { group: 'Configurações', label: 'Minha conta' },
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/')
}

function findCurrent(pathname: string) {
  for (const g of [...NAV_GROUPS, ADMIN_GROUP]) {
    const item = g.items.find((i) => isActive(pathname, i.href))
    if (item) return { group: g.label, label: item.label }
  }
  return EXTRA_TITLES[pathname] ?? null
}

export default function Sidebar({ user }: { user: SessionUser }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const isAdmin = user.role === 'ADMIN'
  const groups = [...NAV_GROUPS, ...(isAdmin ? [ADMIN_GROUP] : [])]
  const current = findCurrent(pathname)

  async function handleSignOut() {
    setSigningOut(true)
    await signOut({ redirectTo: '/login' })
  }

  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const nav = (
    <>
      <div className="flex h-14 shrink-0 items-center gap-2 px-4">
        <Link href="/dashboard" onClick={() => setOpen(false)} className="rounded-lg">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground lg:hidden"
          aria-label="Fechar menu"
        >
          <X aria-hidden="true" weight="bold" className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Navegação principal" className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-1 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400 dark:text-slate-500">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition ${
                        active
                          ? 'bg-surface-2 font-semibold text-foreground shadow-card dark:bg-white/[0.06]'
                          : 'font-medium text-slate-500 hover:bg-surface-2 hover:text-foreground dark:text-slate-400 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-500"
                        />
                      )}
                      <item.icon
                        aria-hidden="true"
                        weight={active ? 'fill' : 'duotone'}
                        className={`h-[18px] w-[18px] shrink-0 ${
                          active
                            ? 'text-brand-600 dark:text-brand-400'
                            : 'text-slate-400 group-hover:text-foreground dark:text-slate-500'
                        }`}
                      />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <div className="flex items-center gap-1">
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 transition hover:bg-surface-2"
            title="Minha conta"
          >
            <Avatar name={user.name} image={user.image} className="h-8 w-8 text-xs" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-foreground">{user.name ?? 'Usuário'}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            aria-label="Sair"
            title="Sair"
          >
            {signingOut ? (
              <LoaderCircle aria-hidden="true" className="h-[18px] w-[18px] animate-spin" />
            ) : (
              <LogOut aria-hidden="true" className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
      </div>
    </>
  )

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:left-64 lg:px-8">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground lg:hidden"
          aria-label="Abrir menu"
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <Link href="/dashboard" className="rounded-lg lg:hidden" aria-label="Início">
          <Logo compact />
        </Link>
        {current && (
          <nav aria-label="Você está em" className="hidden min-w-0 items-center gap-2 text-sm sm:flex">
            <span className="text-muted">{current.group}</span>
            <ChevronRight aria-hidden="true" weight="bold" className="h-3 w-3 text-slate-400" />
            <span className="truncate font-medium text-foreground">{current.label}</span>
          </nav>
        )}
        <div className="ml-auto">
          <HeaderActions defaultTheme={user.theme === 'dark' ? 'dark' : 'light'} />
        </div>
      </header>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex dark:bg-[#0c0c0f]">
        {nav}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-zinc-950/55 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <aside
            id="mobile-nav"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-slide-in-left flex-col border-r border-border bg-surface shadow-pop dark:bg-[#0c0c0f]"
          >
            {nav}
          </aside>
        </div>
      )}
    </>
  )
}
