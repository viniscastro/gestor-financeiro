import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getExistingSessionUserId } from '@/lib/session'
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Bell,
  Calculator,
  Check,
  CreditCard,
  Github,
  Repeat,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from '@/components/icons'
import { buttonClass } from '@/components/ui/button'

type Tone = 'brand' | 'emerald' | 'sky' | 'amber' | 'rose' | 'fuchsia'

const TONES: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-600 ring-brand-100 dark:bg-brand-500/12 dark:text-brand-300 dark:ring-brand-500/25',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20',
  sky: 'bg-sky-50 text-sky-600 ring-sky-100 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-500/20',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/20',
  fuchsia: 'bg-fuchsia-50 text-fuchsia-600 ring-fuchsia-100 dark:bg-fuchsia-500/10 dark:text-fuchsia-400 dark:ring-fuchsia-500/20',
}

const features: { icon: React.ElementType; title: string; description: string; tone: Tone }[] = [
  {
    icon: Wallet,
    title: 'Múltiplas contas',
    description: 'Carteira, poupança, conta corrente e investimentos, cada uma com seu saldo.',
    tone: 'brand',
  },
  {
    icon: CreditCard,
    title: 'Cartões e faturas',
    description: 'Limite disponível, compras parceladas e faturas com vencimento no próximo dia útil.',
    tone: 'fuchsia',
  },
  {
    icon: Repeat,
    title: 'Recorrências',
    description: 'Salário, aluguel e assinaturas lançados automaticamente todo mês.',
    tone: 'sky',
  },
  {
    icon: Calculator,
    title: 'Orçamentos',
    description: 'Limites por categoria com aviso antes de estourar.',
    tone: 'amber',
  },
  {
    icon: Target,
    title: 'Metas',
    description: 'Objetivos com prazo, aportes automáticos e progresso visível.',
    tone: 'emerald',
  },
  {
    icon: BarChart3,
    title: 'Estatísticas',
    description: 'Tendência mensal, gastos por categoria e comparação entre períodos.',
    tone: 'brand',
  },
  {
    icon: ArrowLeftRight,
    title: 'Transferências',
    description: 'Mova valores entre contas sem distorcer suas entradas e saídas.',
    tone: 'sky',
  },
  {
    icon: Bell,
    title: 'Alertas',
    description: 'Lembretes de vencimento por e-mail e notificações no celular.',
    tone: 'rose',
  },
]

const steps = [
  { title: 'Crie sua conta', description: 'Cadastro gratuito com confirmação por e-mail.' },
  { title: 'Adicione suas contas', description: 'Carteiras, bancos, cartões e investimentos com saldo inicial.' },
  { title: 'Registre o dia a dia', description: 'Lance compras ou importe extratos em CSV e OFX.' },
  { title: 'Acompanhe e decida', description: 'Dashboard, gráficos e alertas mostram para onde vai o dinheiro.' },
]

const highlights = [
  'Instale no celular como aplicativo (PWA)',
  'Exportação em Excel e PDF',
  'Importação de extratos CSV e OFX',
  'Tema claro e escuro',
  'Arrastar e soltar para reordenar',
  'Backup completo dos dados',
]

const techStack = ['Next.js 16', 'React 19', 'Tailwind CSS', 'Prisma', 'PostgreSQL', 'Auth.js', 'Vercel']

function ProductPreview() {
  const bars = [62, 78, 58, 84, 66, 90]
  return (
    <div className="surface overflow-hidden p-0 shadow-[0_40px_80px_-32px_rgb(76_29_149/0.35)]">
      <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        <span className="ml-3 truncate rounded-md bg-surface px-2.5 py-0.5 text-[11px] text-muted ring-1 ring-border">
          gestor-financeiro-kappa-five.vercel.app/dashboard
        </span>
      </div>
      <div className="grid gap-3 bg-background p-3 sm:grid-cols-3 sm:p-4">
        <div className="relative isolate overflow-hidden rounded-xl bg-[#0f0e13] p-4 text-white sm:col-span-2">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_0%_0%,rgb(124_58_237/0.4),transparent_55%)]"
          />
          <p className="text-[11px] text-white/55">Saldo total</p>
          <p className="num mt-0.5 text-2xl font-semibold tracking-tight">R$ 41.760,96</p>
          <span className="mt-1.5 inline-flex rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            ↗ +R$ 4.890,28 no mês
          </span>
          <svg viewBox="0 0 300 70" preserveAspectRatio="none" className="mt-2 h-16 w-full" aria-hidden="true">
            <defs>
              <linearGradient id="lp-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 60 C40 56 70 50 100 46 S160 40 190 30 S250 20 300 8 L300 70 L0 70 Z" fill="url(#lp-area)" />
            <path d="M0 60 C40 56 70 50 100 46 S160 40 190 30 S250 20 300 8" fill="none" stroke="#c4b5fd" strokeWidth="2" />
          </svg>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-[11px] font-medium text-muted">Suas contas</p>
          {[
            { name: 'Nubank', value: 'R$ 28.717,75', color: '#8b5cf6' },
            { name: 'Itaú', value: 'R$ 2.705,64', color: '#f97316' },
            { name: 'Investimentos', value: 'R$ 12.500,00', color: '#0ea5e9' },
          ].map((a) => (
            <div key={a.name} className="mt-2.5 flex items-center gap-2">
              <span className="h-5 w-5 rounded-md" style={{ backgroundColor: a.color }} />
              <span className="flex-1 truncate text-xs font-medium text-foreground">{a.name}</span>
              <span className="num text-xs font-semibold text-foreground">{a.value}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:col-span-3 sm:grid-cols-4">
          {[
            { label: 'Entradas', value: 'R$ 12.343,87', Icon: TrendingUp, tone: TONES.emerald },
            { label: 'Saídas', value: 'R$ 9.516,98', Icon: TrendingDown, tone: TONES.rose },
            { label: 'Metas', value: 'R$ 24.600,00', Icon: Target, tone: TONES.brand },
            { label: 'Mercado', value: '29% do mês', Icon: ShoppingCart, tone: TONES.amber },
          ].map(({ label, value, Icon, tone }) => (
            <div key={label} className="rounded-xl border border-border bg-surface p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-muted">{label}</p>
                <span className={`flex h-6 w-6 items-center justify-center rounded-md ring-1 ring-inset ${tone}`}>
                  <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="num mt-2 text-sm font-semibold text-foreground">{value}</p>
            </div>
          ))}
        </div>
        <div className="hidden rounded-xl border border-border bg-surface p-4 sm:col-span-3 sm:block">
          <p className="text-[11px] font-medium text-muted">Tendência mensal</p>
          <div className="mt-3 flex h-20 items-end justify-around gap-3">
            {bars.map((h, i) => (
              <div key={i} className="flex h-full items-end gap-1">
                <span className="w-3 rounded-t bg-[var(--chart-income)]" style={{ height: `${h}%` }} />
                <span className="w-3 rounded-t bg-[var(--chart-expense)]" style={{ height: `${h * 0.68}%` }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default async function LandingPage() {
  if (await getExistingSessionUserId()) redirect('/dashboard')
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[640px] bg-[radial-gradient(60%_60%_at_50%_0%,rgb(124_58_237/0.16),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[640px] opacity-[0.5] [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_50%_60%_at_50%_0%,black,transparent)]"
        />
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24 lg:pt-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted shadow-card">
            <Zap aria-hidden="true" weight="fill" className="h-3.5 w-3.5 text-brand-500" />
            Gratuito, sem anúncios e direto ao ponto
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.05]">
            Seu dinheiro,{' '}
            <span className="bg-gradient-to-r from-brand-600 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent dark:from-brand-400 dark:via-violet-300 dark:to-fuchsia-300">
              finalmente organizado.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg">
            Contas, cartões, orçamentos, metas e recorrências em um só lugar, com gráficos claros e alertas para
            você nunca mais perder um vencimento.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/login?mode=register" className={buttonClass({ size: 'lg', className: 'w-full px-6 sm:w-auto' })}>
              Começar grátis
              <ArrowRight aria-hidden="true" weight="bold" className="h-4 w-4" />
            </Link>
            <a
              href="https://github.com/viniscastro/gestor-financeiro"
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: 'secondary', size: 'lg', className: 'w-full px-6 sm:w-auto' })}
            >
              <Github aria-hidden="true" className="h-4 w-4" />
              Ver no GitHub
            </a>
          </div>

          <div className="mx-auto mt-16 max-w-5xl text-left">
            <ProductPreview />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-600 dark:text-brand-400">Recursos</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Tudo que você precisa, nada que atrapalhe
            </h2>
            <p className="mt-3 text-muted">Ferramentas completas para organizar suas finanças pessoais sem complicação.</p>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="surface group p-5 transition hover:-translate-y-0.5 hover:border-border-strong">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${TONES[f.tone]}`}>
                  <f.icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border bg-surface/60 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-600 dark:text-brand-400">Como funciona</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Em quatro passos</h2>
          </div>
          <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            <div
              aria-hidden="true"
              className="absolute left-[12.5%] right-[12.5%] top-5 hidden h-px bg-gradient-to-r from-transparent via-border-strong to-transparent lg:block"
            />
            {steps.map((s, i) => (
              <li key={s.title} className="relative text-center">
                <span className="relative mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-600 text-sm font-semibold text-white shadow-[0_6px_16px_-4px_rgb(124_58_237/0.5)] ring-4 ring-background">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-[15px] font-semibold text-foreground">{s.title}</h3>
                <p className="mx-auto mt-1.5 max-w-60 text-sm leading-relaxed text-muted">{s.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Highlights */}
      <section className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-600 dark:text-brand-400">Detalhes</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Seus dados, seu controle
            </h2>
            <p className="mt-4 text-muted">
              Feito para o uso de todo dia: rápido no celular, completo no computador e com seus dados sempre
              exportáveis.
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 ring-1 ring-brand-100 dark:bg-brand-500/15 dark:ring-brand-500/25">
                    <Check aria-hidden="true" weight="bold" className="h-3 w-3 text-brand-600 dark:text-brand-300" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="surface divide-y divide-border">
            {[
              { Icon: BarChart3, title: 'Dashboard personalizável', text: 'Escolha quais indicadores aparecem.', tone: TONES.brand },
              { Icon: CreditCard, title: 'Faturas inteligentes', text: 'Vencimento em feriado vai para o próximo dia útil.', tone: TONES.fuchsia },
              { Icon: Smartphone, title: 'Pensado para o celular', text: 'Instale como app e receba notificações.', tone: TONES.sky },
              { Icon: ShieldCheck, title: 'Segurança', text: 'Confirmação por código e limite de tentativas de login.', tone: TONES.emerald },
            ].map(({ Icon, title, text, tone }) => (
              <div key={title} className="flex items-center gap-4 p-5">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${tone}`}>
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{title}</p>
                  <p className="text-sm text-muted">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech stack */}
      <section className="border-t border-border py-14">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Construído com</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {techStack.map((t) => (
              <span key={t} className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground shadow-card">
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#0f0e13] px-6 py-16 text-center text-white sm:px-12">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_20%_0%,rgb(124_58_237/0.45),transparent_60%),radial-gradient(60%_70%_at_90%_100%,rgb(192_38_211/0.3),transparent_60%)]"
          />
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Comece a controlar seu dinheiro hoje
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-white/65">
            É rápido, gratuito e você nunca mais vai se perguntar para onde seu dinheiro foi.
          </p>
          <Link
            href="/login?mode=register"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-7 text-sm font-semibold text-zinc-900 shadow-lg transition hover:bg-white/90 active:scale-[0.98]"
          >
            Criar minha conta grátis
            <ArrowRight aria-hidden="true" weight="bold" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  )
}
