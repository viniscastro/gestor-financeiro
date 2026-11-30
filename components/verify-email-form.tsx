'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LoaderCircle, MailCheck } from '@/components/icons'

export default function VerifyEmailForm({
  initialEmail,
  isLoggedIn = false,
}: {
  initialEmail: string
  isLoggedIn?: boolean
}) {
  const [email, setEmail] = useState(initialEmail)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendIn, setResendIn] = useState(0)
  const router = useRouter()

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error ?? 'Não foi possível confirmar o código')
        return
      }
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    setError('')
    setResending(true)

    try {
      const res = await fetch('/api/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 429) {
          const match = data.error?.match(/(\d+)s/)
          if (match) setResendIn(Number(match[1]))
          else setResendIn(60)
          setError(data.error ?? 'Aguarde um pouco para reenviar')
          return
        }
        setError(data.error ?? 'Não foi possível reenviar o código')
        return
      }
      setResendIn(60)
      setCode('')
    } finally {
      setResending(false)
    }
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
          Confirme seu e-mail
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Enviamos um código de 6 dígitos para validar sua conta
        </p>
      </div>

      <div className="">
        {sent ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900">
              <MailCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="text-lg font-bold text-foreground">
              E-mail confirmado!
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              {isLoggedIn ? 'Redirecionando...' : 'Sua conta foi verificada. Agora é só entrar.'}
            </p>
            {isLoggedIn ? (
              <button
                onClick={() => router.push('/dashboard')}
                className="mt-5 inline-block rounded-lg px-5 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
              >
                Ir para o painel
              </button>
            ) : (
              <Link
                href="/login"
                className="mt-5 inline-block rounded-lg px-5 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
              >
                Fazer login
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-foreground">
                E-mail <span className="text-rose-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label htmlFor="code" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Código de confirmação <span className="text-rose-500">*</span>
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  required
                  className={`${inputClass} text-center text-lg font-bold tracking-[0.5em]`}
                />
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Confirmar código
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={handleResend}
                disabled={resending || resendIn > 0}
                className="text-sm font-medium text-brand-600 transition hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-brand-400 dark:hover:text-brand-300"
              >
                {resending ? 'Enviando...' : resendIn > 0 ? `Reenviar em ${resendIn}s` : 'Reenviar código'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
