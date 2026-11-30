import type { Metadata } from 'next'
import Link from 'next/link'
import Logo from '@/components/logo'
import ThemeToggle from '@/components/theme-toggle'
import { buttonClass } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Gestor Financeiro — Controle financeiro pessoal',
  description:
    'Gerencie suas entradas, saídas, contas, cartões, orçamentos, metas e recorrências em um só lugar. Gráficos, estatísticas e backup incluídos.',
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="rounded-lg" aria-label="Gestor Financeiro, página inicial">
            <span className="sm:hidden">
              <Logo compact />
            </span>
            <span className="hidden sm:inline">
              <Logo />
            </span>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link href="/login" className={buttonClass({ variant: 'ghost', size: 'md' })}>
              Entrar
            </Link>
            <Link href="/login?mode=register" className={buttonClass({ size: 'md' })}>
              Criar conta
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 sm:flex-row sm:justify-between sm:px-6">
          <Logo />
          <p className="text-xs text-muted">
            &copy; {new Date().getFullYear()} Gestor Financeiro. Feito por Vinícius Castro.
          </p>
        </div>
      </footer>
    </div>
  )
}
