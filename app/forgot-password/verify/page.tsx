import { redirect } from 'next/navigation'
import AuthShell from '@/components/auth-shell'
import { getExistingSessionUserId } from '@/lib/session'
import ForgotPasswordCodeForm from '@/components/forgot-password-code-form'

export const dynamic = 'force-dynamic'

export default async function ForgotPasswordVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>
}) {
  if (await getExistingSessionUserId()) redirect('/dashboard')

  const params = await searchParams
  const email = Array.isArray(params.email) ? params.email[0] : (params.email ?? '')

  return (
    <AuthShell>
      <ForgotPasswordCodeForm initialEmail={email} />
    </AuthShell>
  )
}
