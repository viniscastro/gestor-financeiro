import { redirect } from 'next/navigation'
import { getExistingSessionUserId } from '@/lib/session'
import AuthForm from '@/components/auth-form'
import ThemeToggle from '@/components/theme-toggle'

export const dynamic = 'force-dynamic'

type Props = {
  searchParams?: Promise<{ mode?: string | string[] }>
}

export default async function LoginPage({ searchParams }: Props) {
  if (await getExistingSessionUserId()) redirect('/dashboard')

  const params = await searchParams
  const mode = Array.isArray(params?.mode) ? params.mode[0] : params?.mode

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-y-auto p-4">
      <div className="pointer-events-none absolute inset-0 app-backdrop-gradient" />
      <div className="absolute right-4 top-4 z-50">
        <ThemeToggle />
      </div>
      <div className="relative">
        <AuthForm key={mode ?? 'login'} initialMode={mode === 'register' ? 'register' : undefined} />
      </div>
    </div>
  )
}
