'use client'

import { useEffect, useState } from 'react'
import { Download } from '@/components/icons'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Props = {
  compact?: boolean
  onAction?: () => void
}

export default function InstallPwaButton({ compact, onAction }: Props) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    function handleAppInstalled() {
      setInstalled(true)
      setDeferredPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  async function handleInstall() {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
    onAction?.()
  }

  if (!deferredPrompt || installed) return null

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleInstall}
        title="Instalar app"
        aria-label="Instalar app"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
      >
        <Download aria-hidden="true" className="h-5 w-5" />
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      <Download aria-hidden="true" className="h-4 w-4" />
      Instalar app
    </button>
  )
}