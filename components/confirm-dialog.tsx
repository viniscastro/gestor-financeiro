'use client'

import { AlertTriangle, ShieldCheck } from '@/components/icons'
import { Button } from '@/components/ui/button'
import Modal from '@/components/modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  confirmVariant?: 'danger' | 'primary'
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Excluir',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const danger = confirmVariant === 'danger'

  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="flex items-start gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
            danger
              ? 'bg-rose-50 text-rose-600 ring-rose-200 dark:bg-rose-500/12 dark:text-rose-400 dark:ring-rose-500/25'
              : 'bg-brand-50 text-brand-600 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
          }`}
        >
          {danger ? (
            <AlertTriangle aria-hidden="true" className="h-5 w-5" />
          ) : (
            <ShieldCheck aria-hidden="true" className="h-5 w-5" />
          )}
        </div>
        <p className="min-w-0 flex-1 pt-2 text-sm leading-relaxed text-muted">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          Cancelar
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
