'use client'

import { useEffect, useRef, useState } from 'react'
import { GripVertical, LoaderCircle, Pencil, Plus, Tag, Trash2 } from '@/components/icons'
import type { AccountTypeDto } from '@/lib/types'
import CategoryIcon from '@/components/category-icon'
import ConfirmDialog from '@/components/confirm-dialog'
import Modal from '@/components/modal'
import { toast } from 'sonner'
import { ACCOUNT_TYPE_ICONS, CATEGORY_COLORS } from '@/lib/categories'
import ColorPicker from '@/components/color-picker'

export default function AccountTypesManager() {
  const [types, setTypes] = useState<AccountTypeDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState<string>(CATEGORY_COLORS[0])
  const [newIcon, setNewIcon] = useState<string>(ACCOUNT_TYPE_ICONS[0])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [editing, setEditing] = useState<AccountTypeDto | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<AccountTypeDto | null>(null)
  const dragItem = useRef<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [touchDragging, setTouchDragging] = useState(false)
  const touchCurrentIndex = useRef<number | null>(null)

  useEffect(() => {
    function onStart(e: TouchEvent) {
      const grip = (e.target as HTMLElement).closest('[data-touch-grip]')
      if (!grip) return
      e.preventDefault()
      const item = grip.closest('[data-drag-index]')
      if (!item) return
      const idx = Number(item.getAttribute('data-drag-index'))
      if (isNaN(idx)) return
      touchCurrentIndex.current = idx
      dragItem.current = idx
      setTouchDragging(true)
    }
    document.addEventListener('touchstart', onStart, { passive: false })
    return () => document.removeEventListener('touchstart', onStart)
  }, [])

  useEffect(() => {
    if (!touchDragging) return

    function onMove(e: TouchEvent) {
      if (touchCurrentIndex.current === null) return
      e.preventDefault()
      const touch = e.touches[0]
      const el = document.elementFromPoint(touch.clientX, touch.clientY)
      const item = el?.closest('[data-drag-index]') as HTMLElement | null
      if (item) {
        const idx = Number(item.getAttribute('data-drag-index'))
        if (!isNaN(idx)) setDragOverIndex(idx)
      }
    }

    function onEnd() {
      if (dragItem.current !== null && dragOverIndex !== null && dragItem.current !== dragOverIndex) {
        const updated = [...types]
        const [moved] = updated.splice(dragItem.current, 1)
        updated.splice(dragOverIndex, 0, moved)
        setTypes(updated)
        fetch('/api/account-types', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: updated.map((t) => t.id) }),
        })
      }
      setDragOverIndex(null)
      dragItem.current = null
      touchCurrentIndex.current = null
      setTouchDragging(false)
    }

    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('touchend', onEnd)
    document.addEventListener('touchcancel', onEnd)
    return () => {
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [touchDragging, dragOverIndex, types])

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const res = await fetch('/api/account-types', { cache: 'no-store' })
        if (!res.ok) throw new Error('Erro ao carregar')
        const data = (await res.json()) as AccountTypeDto[]
        if (!cancelled) {
          setTypes(data)
          setError('')
        }
      } catch {
        if (!cancelled) setError('Não foi possível carregar os tipos de conta.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => { cancelled = true }
  }, [])

  async function reload() {
    try {
      const res = await fetch('/api/account-types', { cache: 'no-store' })
      if (!res.ok) throw new Error('Erro ao carregar')
      setTypes((await res.json()) as AccountTypeDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar os tipos de conta.')
    }
  }

  function openCreate() {
    setEditing(null)
    setNewName('')
    setNewColor(CATEGORY_COLORS[0])
    setNewIcon(ACCOUNT_TYPE_ICONS[0])
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(type: AccountTypeDto) {
    setEditing(type)
    setNewName(type.name)
    setNewColor(type.color)
    setNewIcon(type.icon)
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = { name: newName, color: newColor, icon: newIcon }
      const res = await fetch(
        editing ? `/api/account-types/${editing.id}` : '/api/account-types',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFormError(data.error ?? 'Erro ao salvar tipo')
        return
      }
      setModalOpen(false)
      setEditing(null)
      await reload()
    } finally {
      setSaving(false)
    }
  }

  function handleDelete(type: AccountTypeDto) {
    setConfirmTarget(type)
    setConfirmOpen(true)
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    const res = await fetch(`/api/account-types/${confirmTarget.id}`, { method: 'DELETE' })
    setConfirmOpen(false)
    setConfirmTarget(null)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error ?? 'Erro ao excluir o tipo.')
      return
    }
    await reload()
    toast.success('Tipo excluído')
  }

  function handleDragStart(index: number) {
    dragItem.current = index
  }

  function handleDragEnter(index: number) {
    setDragOverIndex(index)
  }

  function handleDragEnd() {
    if (dragItem.current === null || dragOverIndex === null) {
      setDragOverIndex(null)
      dragItem.current = null
      return
    }
    if (dragItem.current === dragOverIndex) {
      setDragOverIndex(null)
      dragItem.current = null
      return
    }
    const updated = [...types]
    const [moved] = updated.splice(dragItem.current, 1)
    updated.splice(dragOverIndex, 0, moved)
    setTypes(updated)
    fetch('/api/account-types', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: updated.map((t) => t.id) }),
    })
    setDragOverIndex(null)
    dragItem.current = null
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">Tipos de conta</h1>
          <p className="text-sm text-muted">
            Gerencie os tipos usados pelas suas contas
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Novo tipo
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="surface flex items-center justify-center p-16">
          <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : types.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-surface/50 px-6 py-12 text-center">
          <Tag aria-hidden="true" className="mb-1 h-12 w-12 rounded-xl border border-border bg-surface-2 p-3 text-muted" />
          <p className="mt-3 text-sm font-medium text-foreground">
            Nenhum tipo de conta ainda.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden surface">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {types.map((type, index) => (
              <li
                key={type.id}
                data-drag-index={index}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragEnd={handleDragEnd}
                onDragOver={handleDragOver}
                className={`group flex items-center gap-2 py-3 transition hover:bg-surface-2 ${
                  dragOverIndex === index ? 'border-t-2 border-t-brand-500' : ''
                }`}
                style={{ paddingLeft: '16px', paddingRight: '16px' }}
              >
                <div
                  data-touch-grip
                  className="flex h-10 w-10 shrink-0 touch-none cursor-grab items-center justify-center text-slate-300 transition hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"
                >
                  <GripVertical aria-hidden="true" className="h-5 w-5" />
                </div>
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg"
                  style={{ backgroundColor: type.color }}
                >
                  <CategoryIcon icon={type.icon} className="h-4 w-4 text-white" />
                </div>
                <span className="flex-1 truncate text-sm font-medium text-foreground">
                  {type.name}
                </span>
                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {type.slug}
                </span>
                <div className="flex shrink-0 gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => openEdit(type)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
                    aria-label="Editar"
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(type)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    aria-label="Excluir"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Editar tipo de conta' : 'Novo tipo de conta'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="typeName" className="mb-1.5 block text-[13px] font-medium text-foreground">
                Nome <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
              </label>
              <input
                id="typeName"
                type="text"
                placeholder="Ex: Conta conjunta, Vale alimentação..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                maxLength={40}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Cor
              </label>
              <ColorPicker value={newColor} onChange={setNewColor} />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                Ícone
              </label>
              <div className="flex flex-wrap gap-1">
                {ACCOUNT_TYPE_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setNewIcon(ic)}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                      newIcon === ic
                        ? 'bg-brand-500 text-white ring-2 ring-brand-500'
                        : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                    aria-label={`Ícone: ${ic.replace(/-/g, ' ')}`}
                  >
                    <CategoryIcon icon={ic} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>

            {formError && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
              {editing ? 'Salvar alterações' : 'Criar tipo'}
            </button>
          </form>
        </Modal>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Excluir tipo de conta"
        message={`Tem certeza que deseja excluir o tipo "${confirmTarget?.name ?? ''}"? Essa ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null) }}
      />
    </div>
  )
}