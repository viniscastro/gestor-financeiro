import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Id do usuário logado, mas só se ele ainda existir no banco.
//
// O JWT da sessão continua válido mesmo depois que a conta é excluída. Sem
// esta checagem, /login redirecionava para /dashboard (há sessão), e o layout
// do app devolvia para /login (usuário não existe): laço infinito
// (ERR_TOO_MANY_REDIRECTS).
export async function getExistingSessionUserId(): Promise<string | null> {
  const session = await auth()
  const id = session?.user?.id
  if (!id) return null
  try {
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true } })
    return user?.id ?? null
  } catch {
    // Banco indisponível: não redireciona; a página de login continua acessível.
    return null
  }
}
