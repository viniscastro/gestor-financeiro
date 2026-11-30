import { redirect } from 'next/navigation'
import AuthShell from '@/components/auth-shell'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import VerifyEmailForm from '@/components/verify-email-form'

export const dynamic = 'force-dynamic'

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>
}) {
  const session = await auth()
  const params = await searchParams
  const email = Array.isArray(params.email) ? params.email[0] : (params.email ?? '')

  if (session?.user?.id && email) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { emailVerified: true },
    })
    if (user?.emailVerified) redirect('/dashboard')
  } else if (session?.user?.id && !email) {
    redirect('/dashboard')
  }

  return (
    <AuthShell>
      <VerifyEmailForm initialEmail={email} isLoggedIn={Boolean(session?.user?.id)} />
    </AuthShell>
  )
}
