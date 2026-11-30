import { z } from 'zod'
import { TRANSACTION_TYPES } from '@/lib/categories'
import type { TransactionDto } from '@/lib/types'

export const transactionSchema = z.object({
  transactionType: z.enum(TRANSACTION_TYPES),
  description: z.string().trim().min(1, 'Informe uma descrição').max(100),
  amount: z
    .number()
    .positive('O valor deve ser maior que zero'),
  accountId: z.string().nullable().optional(),
  creditCardId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  date: z.string().min(1, 'Informe a data'),
  recurringId: z.string().nullable().optional(),
  occurrenceMonth: z.string().nullable().optional(),
  installments: z.number().int().min(1).optional(),
})

export type TransactionInput = z.infer<typeof transactionSchema>

export function amountToCents(amount: number): number {
  return Math.round(amount * 100)
}

type TransactionWithRelations = {
  id: string
  transactionType: string
  description: string
  amount: number
  date: Date
  accountId: string | null
  categoryId: string | null
  transferGroupId: string | null
  recurringId: string | null
  occurrenceMonth: string | null
  creditCardId: string | null
  installmentGroupId: string | null
  installmentCurrent: number | null
  installmentTotal: number | null
  account: { name: string; color: string } | null
  creditCard?: { name: string } | null
  category: { id: string; name: string; color: string; icon?: string } | null
}

export function toTransactionDto(t: TransactionWithRelations): TransactionDto {
  return {
    id: t.id,
    transactionType: t.transactionType as TransactionDto['transactionType'],
    description: t.description,
    amount: t.amount,
    date: t.date.toISOString().slice(0, 10),
    accountId: t.accountId,
    accountName: t.account?.name ?? '',
    accountColor: t.account?.color ?? '#10b981',
    creditCardId: t.creditCardId,
    creditCardName: t.creditCard?.name ?? null,
    categoryId: t.category?.id ?? null,
    categoryName: t.category?.name ?? null,
    categoryColor: t.category?.color ?? null,
    categoryIcon: t.category?.icon ?? null,
    transferGroupId: t.transferGroupId,
    recurringId: t.recurringId,
    occurrenceMonth: t.occurrenceMonth,
    installmentGroupId: t.installmentGroupId ?? null,
    installmentCurrent: t.installmentCurrent ?? null,
    installmentTotal: t.installmentTotal ?? null,
  }
}
