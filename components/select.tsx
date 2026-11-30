'use client'

import { useEffect, useRef, useState, useCallback, useId } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from '@/components/icons'

export type SelectOption = {
  value: string
  label: string
  disabled?: boolean
  depth?: number
}

type SelectProps = {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  id?: string
  required?: boolean
  disabled?: boolean
  className?: string
}

type DropdownPos = {
  top: number
  left: number
  width: number
  openAbove: boolean
}

const MAX_HEIGHT = 260
const DROPDOWN_MARGIN = 4

export default function Select({
  value,
  onChange,
  options,
  placeholder = 'Selecione...',
  id,
  required,
  disabled,
  className = '',
}: SelectProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [pos, setPos] = useState<DropdownPos | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const autoId = useId()
  const listboxId = `${autoId}-listbox`
  const labelId = `${autoId}-label`

  const selected = options.find((o) => o.value === value)
  const enabledOptions = options.filter((o) => !o.disabled)

  const close = useCallback(() => {
    setOpen(false)
    setActiveIndex(-1)
    setPos(null)
    triggerRef.current?.focus()
  }, [])

  const selectOption = useCallback(
    (opt: SelectOption) => {
      if (!opt.disabled) {
        onChange(opt.value)
        close()
      }
    },
    [onChange, close]
  )

  const openDropdown = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const itemHeight = 42
    const estimatedHeight = Math.min(MAX_HEIGHT, options.length * itemHeight + 12)
    const spaceBelow = window.innerHeight - rect.bottom - DROPDOWN_MARGIN
    const spaceAbove = rect.top - DROPDOWN_MARGIN
    const openAbove = spaceBelow < estimatedHeight && spaceAbove > spaceBelow

    const width = Math.min(rect.width, window.innerWidth - 16)
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
    const top = openAbove
      ? Math.max(8, rect.top - estimatedHeight - DROPDOWN_MARGIN)
      : rect.bottom + DROPDOWN_MARGIN

    setPos({ top, left, width, openAbove })
    setOpen(true)
    const idx = enabledOptions.findIndex((o) => o.value === value)
    setActiveIndex(idx >= 0 ? idx : 0)
  }, [options, enabledOptions, value])

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      const isInside =
        (ref.current && ref.current.contains(e.target as Node)) ||
        (listRef.current && listRef.current.contains(e.target as Node))
      if (!isInside) close()
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, close])

  useEffect(() => {
    if (!open) return
    function handleViewportChange(e: Event) {
      const target = e.target as Node | null
      if (listRef.current && target && listRef.current.contains(target)) return
      close()
    }
    window.addEventListener('resize', handleViewportChange)
    document.addEventListener('scroll', handleViewportChange, true)
    return () => {
      window.removeEventListener('resize', handleViewportChange)
      document.removeEventListener('scroll', handleViewportChange, true)
    }
  }, [open, close])

  useEffect(() => {
    if (open && activeIndex >= 0) {
      const items = listRef.current?.querySelectorAll<HTMLElement>('[role="option"]')
      items?.[activeIndex]?.scrollIntoView({ block: 'nearest' })
    }
  }, [open, activeIndex])

  function handleTriggerKeyDown(e: React.KeyboardEvent) {
    if (disabled) return
    switch (e.key) {
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (!open) {
          openDropdown()
        } else if (activeIndex >= 0) {
          selectOption(enabledOptions[activeIndex])
        }
        break
      case 'ArrowDown':
        e.preventDefault()
        if (!open) {
          openDropdown()
        } else {
          setActiveIndex((i) => (i + 1) % enabledOptions.length)
        }
        break
      case 'ArrowUp':
        e.preventDefault()
        if (open) {
          setActiveIndex((i) => (i - 1 + enabledOptions.length) % enabledOptions.length)
        }
        break
      case 'Home':
        if (open) {
          e.preventDefault()
          setActiveIndex(0)
        }
        break
      case 'End':
        if (open) {
          e.preventDefault()
          setActiveIndex(enabledOptions.length - 1)
        }
        break
    }
  }

  function handleOptionKeyDown(e: React.KeyboardEvent, opt: SelectOption) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      selectOption(opt)
    }
  }

  return (
    <>
      <div ref={ref} className={`relative ${className}`}>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          aria-labelledby={labelId}
          aria-required={required || undefined}
          disabled={disabled}
          onClick={() => (open ? close() : openDropdown())}
          onKeyDown={handleTriggerKeyDown}
          className={`flex h-10 w-full items-center justify-between rounded-lg border bg-surface px-3 text-left text-sm shadow-card outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 ${
            open
              ? 'border-brand-500 ring-4 ring-brand-500/15'
              : 'border-border hover:border-border-strong'
          } ${selected ? 'text-foreground' : 'text-muted'}`}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown
            className={`ml-2 h-4 w-4 shrink-0 text-slate-400 transition-transform dark:text-slate-500 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {open && pos && typeof document !== 'undefined' &&
        createPortal(
          <div
            id={listboxId}
            ref={listRef}
            role="listbox"
            aria-labelledby={labelId}
            style={{
              top: pos.top,
              left: pos.left,
              width: pos.width,
              maxHeight: MAX_HEIGHT,
            }}
            className="fixed z-[100] animate-pop-in overflow-auto rounded-xl border border-border bg-surface p-1 shadow-pop"
          >
            {options.map((opt) => {
              const isEnabled = !opt.disabled
              const optionIndex = enabledOptions.indexOf(opt)
              const isActive = optionIndex === activeIndex
              return (
                <div
                  key={opt.value}
                  role="option"
                  aria-selected={opt.value === value}
                  aria-disabled={opt.disabled || undefined}
                  data-disabled={opt.disabled || undefined}
                  tabIndex={-1}
                  onClick={() => selectOption(opt)}
                  onKeyDown={(e) => handleOptionKeyDown(e, opt)}
                  onMouseEnter={() => isEnabled && setActiveIndex(optionIndex)}
                  className={`flex w-full items-center rounded-md py-2 pr-2.5 text-left text-sm transition ${
                    opt.disabled
                      ? 'cursor-not-allowed text-slate-300 dark:text-slate-600'
                      : isActive
                        ? 'bg-surface-2 text-foreground'
                        : 'text-foreground'
                  } ${opt.value === value ? 'font-semibold' : ''}`}
                  style={{ paddingLeft: `${10 + (opt.depth ?? 0) * 20}px` }}
                >
                  {opt.depth ? <span className="mr-1.5 text-slate-400 dark:text-slate-500">└</span> : null}
                  <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                  {opt.value === value && (
                    <Check aria-hidden="true" weight="bold" className="ml-2 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                  )}
                </div>
              )
            })}
            {!options.some((o) => o.value === value) && required && (
              <div
                role="option"
                aria-selected={false}
                aria-disabled="true"
                className="mt-1 border-t border-border px-2.5 py-2 text-sm text-muted"
              >
                {placeholder}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  )
}
