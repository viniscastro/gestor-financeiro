import { redirect } from 'next/navigation'
import AuthShell from '@/components/auth-shell'
import { getExistingSessionUserId } from '@/lib/session'
import ForgotPasswordEmailForm from '@/components/forgot-password-email-form'

export const dynamic = 'force-dynamic'

export default async function ForgotPasswordPage() {
  if (await getExistingSessionUserId()) redirect('/dashboard')

  return (
    <AuthShell>
      <ForgotPasswordEmailForm />
    </AuthShell>
  )
}
