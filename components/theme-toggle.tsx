'use client'

import { useSyncExternalStore } from 'react'
import { Moon, Sun } from '@/components/icons'

type Theme = 'light' | 'dark'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

function getTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, getTheme, () => null)

  if (!theme) return null

  function toggle() {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    document.documentElement.classList.toggle('dark', next === 'dark')
    localStorage.setItem('gf-theme', next)
  }

  const Icon = theme === 'light' ? Sun : Moon
  const label = theme === 'light' ? 'Tema claro' : 'Tema escuro'

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={`Alternar tema (atual: ${label})`}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground aria-expanded:bg-surface-2 aria-expanded:text-foreground"
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
    </button>
  )
}
