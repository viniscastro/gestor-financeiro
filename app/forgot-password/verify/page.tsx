import { redirect } from 'next/navigation'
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div className="pointer-events-none absolute inset-0 app-backdrop-gradient" />
      <div className="relative">
        <ForgotPasswordCodeForm initialEmail={email} />
      </div>
    </div>
  )
}
