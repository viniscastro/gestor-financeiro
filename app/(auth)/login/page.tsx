import { redirect } from 'next/navigation'
import { getExistingSessionUserId } from '@/lib/session'
import AuthForm from '@/components/auth-form'
import AuthShell from '@/components/auth-shell'

export const dynamic = 'force-dynamic'

type Props = {
  searchParams?: Promise<{ mode?: string | string[] }>
}

export default async function LoginPage({ searchParams }: Props) {
  if (await getExistingSessionUserId()) redirect('/dashboard')

  const params = await searchParams
  const mode = Array.isArray(params?.mode) ? params.mode[0] : params?.mode

  return (
    <AuthShell>
      <AuthForm key={mode ?? 'login'} initialMode={mode === 'register' ? 'register' : undefined} />
    </AuthShell>
  )
}
