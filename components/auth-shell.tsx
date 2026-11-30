import Link from 'next/link'
import Logo from '@/components/logo'
import ThemeToggle from '@/components/theme-toggle'
import { Check } from '@/components/icons'

const HIGHLIGHTS = [
  'Contas, cartões e faturas em um só lugar',
  'Vencimentos ajustados para o próximo dia útil',
  'Orçamentos, metas e alertas no seu ritmo',
]

// Moldura das telas de autenticação: painel da marca à esquerda (desktop) e o
// formulário à direita.
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative isolate hidden overflow-hidden bg-[#0f0e13] p-10 text-white lg:flex lg:flex-col xl:p-14">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(90%_60%_at_0%_0%,rgb(124_58_237/0.45),transparent_60%),radial-gradient(70%_60%_at_100%_100%,rgb(192_38_211/0.25),transparent_60%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(rgb(255_255_255)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        />

        <Link href="/" className="w-fit rounded-lg [&_span]:text-white">
          <Logo />
        </Link>

        <div className="my-auto max-w-md py-12">
          <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight xl:text-[44px]">
            Seu dinheiro,{' '}
            <span className="bg-gradient-to-r from-violet-300 to-fuchsia-300 bg-clip-text text-transparent">
              finalmente organizado.
            </span>
          </h2>
          <p className="mt-4 text-base text-white/60">
            Acompanhe entradas, saídas e faturas com clareza e tome decisões melhores todo mês.
          </p>
          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((h) => (
              <li key={h} className="flex items-center gap-3 text-sm text-white/80">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
                  <Check aria-hidden="true" weight="bold" className="h-3 w-3 text-violet-300" />
                </span>
                {h}
              </li>
            ))}
          </ul>

          {/* Miniatura do card de saldo do app */}
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-white/50">Saldo total</p>
                <p className="num mt-1 text-2xl font-semibold tracking-tight">R$ 41.760,96</p>
              </div>
              <span className="rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                +13,3%
              </span>
            </div>
            <svg viewBox="0 0 300 60" preserveAspectRatio="none" className="mt-3 h-14 w-full" aria-hidden="true">
              <defs>
                <linearGradient id="auth-spark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 52 C40 46 60 44 90 38 S150 34 180 26 S240 18 300 6 L300 60 L0 60 Z" fill="url(#auth-spark)" />
              <path d="M0 52 C40 46 60 44 90 38 S150 34 180 26 S240 18 300 6" fill="none" stroke="#c4b5fd" strokeWidth="2" />
            </svg>
          </div>
        </div>

        <p className="text-xs text-white/40">&copy; {new Date().getFullYear()} Gestor Financeiro</p>
      </aside>

      <main className="relative flex min-h-screen flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="rounded-lg lg:invisible" aria-label="Página inicial">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-start justify-center pb-10 pt-12 sm:items-center sm:pt-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
      </main>
    </div>
  )
}
