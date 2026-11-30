import { redirect } from 'next/navigation'
import AuthShell from '@/components/auth-shell'
import { getExistingSessionUserId } from '@/lib/session'
import ForgotPasswordResetForm from '@/components/forgot-password-reset-form'

export const dynamic = 'force-dynamic'

export default async function ForgotPasswordResetPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>
}) {
  if (await getExistingSessionUserId()) redirect('/dashboard')

  const params = await searchParams
  const email = Array.isArray(params.email) ? params.email[0] : (params.email ?? '')

  return (
    <AuthShell>
      <ForgotPasswordResetForm initialEmail={email} />
    </AuthShell>
  )
}
