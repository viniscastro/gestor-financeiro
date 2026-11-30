'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { ArrowRight, Eye, EyeOff } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Field, inputClass } from '@/components/ui/field'

type Mode = 'login' | 'register'

type Props = {
  initialMode?: Mode
}

export default function AuthForm({ initialMode }: Props = {}) {
  const [mode, setMode] = useState<Mode>(initialMode ?? 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('As senhas não coincidem')
          return
        }
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setError(data.error ?? 'Não foi possível criar a conta')
          return
        }
        router.push(`/verify-email?email=${encodeURIComponent(email)}`)
        return
      }

      const result = await signIn('credentials', {
        redirect: false,
        email,
        password,
      })

      const code = result?.code ?? result?.error

      if (code === 'email_not_verified') {
        router.push(`/verify-email?email=${encodeURIComponent(email)}`)
        return
      }

      if (code === 'db_unavailable') {
        setError('Não foi possível conectar ao servidor. Tente novamente em instantes.')
        return
      }

      if (code === 'rate_limited') {
        setError('Muitas tentativas. Aguarde alguns minutos e tente novamente.')
        return
      }

      if (result?.error) {
        setError('E-mail ou senha inválidos')
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Não foi possível conectar ao servidor. Tente novamente em instantes.')
    } finally {
      setLoading(false)
    }
  }

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
    setConfirmPassword('')
  }

  const eyeButton = (label: string) => (
    <button
      type="button"
      onClick={() => setShowPassword((s) => !s)}
      aria-label={label}
      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition hover:bg-surface-2 hover:text-foreground"
    >
      {showPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
    </button>
  )

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
          {mode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {mode === 'login'
            ? 'Entre para acompanhar suas finanças.'
            : 'Leva menos de um minuto. É grátis.'}
        </p>
      </div>

      <div role="tablist" aria-label="Entrar ou criar conta" className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-2 p-1">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => switchMode(m)}
            className={`h-9 rounded-md text-sm transition ${
              mode === m
                ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                : 'font-medium text-muted hover:text-foreground'
            }`}
          >
            {m === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <Field label="Nome" htmlFor="name" required>
            <input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Seu nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={inputClass}
            />
          </Field>
        )}

        <Field label="E-mail" htmlFor="email" required>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
          />
        </Field>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="block text-[13px] font-medium text-foreground">
              Senha<span aria-hidden="true" className="ml-0.5 text-rose-500">*</span>
              <span className="sr-only"> (obrigatório)</span>
            </label>
            {mode === 'login' && (
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-brand-600 transition hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
              >
                Esqueceu a senha?
              </Link>
            )}
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="••••••••"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={`${inputClass} pr-11`}
            />
            {eyeButton(showPassword ? 'Ocultar senha' : 'Mostrar senha')}
          </div>
          {mode === 'register' && <p className="text-xs text-muted">Mínimo de 6 caracteres.</p>}
        </div>

        {mode === 'register' && (
          <Field label="Confirmar senha" htmlFor="confirmPassword" required>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className={`${inputClass} pr-11`}
              />
              {eyeButton(showPassword ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha')}
            </div>
          </Field>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
          >
            {error}
          </p>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          {mode === 'login' ? 'Entrar' : 'Criar conta'}
          {!loading && <ArrowRight aria-hidden="true" weight="bold" className="h-4 w-4" />}
        </Button>

        {mode === 'register' && (
          <p className="text-center text-xs text-muted">
            Ao criar a conta, enviaremos um código para confirmar seu e-mail.
          </p>
        )}
      </form>
    </div>
  )
}
