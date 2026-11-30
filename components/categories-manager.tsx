'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  GripVertical,
  LoaderCircle,
  Pencil,
  Plus,
  Tags,
  Trash2,
  TrendingDown,
  TrendingUp,
} from '@/components/icons'
import type { TransactionType } from '@/lib/types'
import type { CategoryDto } from '@/lib/types'
import CategoryIcon from '@/components/category-icon'
import ConfirmDialog from '@/components/confirm-dialog'
import Modal from '@/components/modal'
import Select from '@/components/select'
import { toast } from 'sonner'
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/categories'
import ColorPicker from '@/components/color-picker'

export default function CategoriesManager() {
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<TransactionType>('INCOME')
  const [newColor, setNewColor] = useState<string>(CATEGORY_COLORS[0])
  const [newIcon, setNewIcon] = useState<string>(CATEGORY_ICONS[0])
  const [newParentId, setNewParentId] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [tab, setTab] = useState<TransactionType>('INCOME')
  const [editing, setEditing] = useState<CategoryDto | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<CategoryDto | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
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
        const filteredNow = categories.filter((c) => c.type === tab)
        const [moved] = filteredNow.splice(dragItem.current, 1)
        filteredNow.splice(dragOverIndex, 0, moved)

        const others = categories.filter((c) => c.type !== tab)
        const updated = tab === 'INCOME' ? [...filteredNow, ...others] : [...others, ...filteredNow]
        setCategories(updated)

        const ids = updated.map((c) => c.id)
        fetch('/api/categories', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids }),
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
  }, [touchDragging, dragOverIndex, categories, tab])

  async function reload() {
    try {
      const res = await fetch('/api/categories', { cache: 'no-store' })
      if (!res.ok) throw new Error('Erro ao carregar')
      setCategories((await res.json()) as CategoryDto[])
      setError('')
    } catch {
      setError('Não foi possível carregar as categorias.')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const res = await fetch('/api/categories', { cache: 'no-store' })
        if (!res.ok) throw new Error('Erro ao carregar')
        const data = (await res.json()) as CategoryDto[]
        if (!cancelled) {
          setCategories(data)
          setError('')
        }
      } catch {
        if (!cancelled) setError('Não foi possível carregar as categorias.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => { cancelled = true }
  }, [])

  function openCreate(type: TransactionType, parentId?: string) {
    setEditing(null)
    setNewName('')
    setNewType(type)
    setNewColor(CATEGORY_COLORS[0])
    setNewIcon(CATEGORY_ICONS[0])
    setNewParentId(parentId ?? '')
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(cat: CategoryDto) {
    setEditing(cat)
    setNewName(cat.name)
    setNewType(cat.type)
    setNewColor(cat.color)
    setNewIcon(cat.icon)
    setNewParentId(cat.parentId ?? '')
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        name: newName,
        type: newType,
        color: newColor,
        icon: newIcon,
        parentId: newParentId || null,
      }
      const res = await fetch(
        editing ? `/api/categories/${editing.id}` : '/api/categories',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFormError(data.error ?? 'Erro ao salvar categoria')
        return
      }
      setModalOpen(false)
      setEditing(null)
      await reload()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(cat: CategoryDto) {
    setConfirmTarget(cat)
    setConfirmOpen(true)
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    const res = await fetch(`/api/categories/${confirmTarget.id}`, { method: 'DELETE' })
    setConfirmOpen(false)
    setConfirmTarget(null)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error ?? 'Erro ao excluir a categoria.')
      return
    }
    await reload()
    toast.success('Categoria excluída', {
      action: { label: 'Desfazer', onClick: () => undoCreate(confirmTarget!) },
    })
  }

  async function undoCreate(cat: CategoryDto) {
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cat.name, type: cat.type, color: cat.color, icon: cat.icon }),
    })
    if (res.ok) await reload()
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

    const filteredNow = categories.filter((c) => c.type === tab)
    const [moved] = filteredNow.splice(dragItem.current, 1)
    filteredNow.splice(dragOverIndex, 0, moved)

    const others = categories.filter((c) => c.type !== tab)
    const updated = tab === 'INCOME' ? [...filteredNow, ...others] : [...others, ...filteredNow]
    setCategories(updated)

    const ids = updated.map((c) => c.id)
    fetch('/api/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    })

    setDragOverIndex(null)
    dragItem.current = null
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-card outline-none transition placeholder:text-slate-400 hover:border-border-strong focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-900 dark:placeholder:text-slate-500'

  const filtered = categories.filter((c) => c.type === tab)

  const parentOptions = filtered.map((c) => ({ value: c.id, label: c.name }))

  function renderCategory(cat: CategoryDto, index: number, depth: number = 0) {
    const hasChildren = cat.children.length > 0
    const isCollapsed = collapsed.has(cat.id)
    return (
      <Fragment key={cat.id}>
        <li
          data-drag-index={depth === 0 ? index : undefined}
          draggable={depth === 0}
          onDragStart={depth === 0 ? () => handleDragStart(index) : undefined}
          onDragEnter={depth === 0 ? () => handleDragEnter(index) : undefined}
          onDragEnd={depth === 0 ? handleDragEnd : undefined}
          onDragOver={depth === 0 ? handleDragOver : undefined}
          className={`group flex items-center gap-2 py-3 transition hover:bg-surface-2 ${
            depth === 0 && dragOverIndex === index ? 'border-t-2 border-t-brand-500' : ''
          }`}
          style={{ paddingLeft: `${16 + depth * 40}px`, paddingRight: '16px' }}
        >
          {depth === 0 && (
            <div
              data-touch-grip
              className="flex h-10 w-10 shrink-0 touch-none cursor-grab items-center justify-center text-slate-300 transition hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"
            >
              <GripVertical aria-hidden="true" className="h-5 w-5" />
            </div>
          )}
          {depth > 0 && (
            <span className="flex w-4 shrink-0 items-center text-slate-300 dark:text-slate-600">
              <span className="block h-px w-4 bg-slate-300 dark:bg-slate-600" />
            </span>
          )}
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setCollapsed((prev) => {
                  const next = new Set(prev)
                  if (next.has(cat.id)) next.delete(cat.id)
                  else next.add(cat.id)
                  return next
                })
              }}
              className="flex h-6 w-6 shrink-0 items-center justify-center self-center rounded text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300"
              aria-label={isCollapsed ? 'Expandir subcategorias' : 'Recolher subcategorias'}
            >
              <ChevronDown
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
              />
            </button>
          ) : (
            <span className="w-6 shrink-0" />
          )}
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg"
            style={{ backgroundColor: `${cat.color}1f`, color: cat.color }}
          >
            <CategoryIcon icon={cat.icon} className="h-[18px] w-[18px]" />
          </div>
          <span className="flex-1 truncate text-sm font-medium text-foreground">
            {cat.name}
          </span>
          {depth > 0 && (
            <span className="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted ring-1 ring-inset ring-border">
              sub
            </span>
          )}
          <div className="flex shrink-0 gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            {depth === 0 && (
              <button
                type="button"
                onClick={() => openCreate(tab, cat.id)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
                aria-label="Adicionar subcategoria"
                title="Adicionar subcategoria"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => openEdit(cat)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
              aria-label="Editar"
            >
              <Pencil aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleDelete(cat)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
              aria-label="Excluir"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </li>
        {hasChildren && !isCollapsed && cat.children.map((child, ci) => renderCategory(child, ci, depth + 1))}
      </Fragment>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">Categorias</h1>
          <p className="text-sm text-muted">
            Gerencie as categorias de entradas e saídas
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate(tab)}
          className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_1px_2px_rgb(76_29_149/0.35)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 active:scale-[0.98] transition"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Nova categoria
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      )}

      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-2 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'INCOME'}
          onClick={() => setTab('INCOME')}
          className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
            tab === 'INCOME'
              ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
              : 'text-muted hover:text-foreground'
          }`}
        >
          <TrendingUp aria-hidden="true" className="h-4 w-4" />
          Entrada
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'EXPENSE'}
          onClick={() => setTab('EXPENSE')}
          className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
            tab === 'EXPENSE'
              ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
              : 'text-muted hover:text-foreground'
          }`}
        >
          <TrendingDown aria-hidden="true" className="h-4 w-4" />
          Saída
        </button>
      </div>

      {loading ? (
        <div className="surface flex items-center justify-center p-16">
          <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-surface/50 px-6 py-12 text-center">
          <Tags aria-hidden="true" className="mb-1 h-12 w-12 rounded-xl border border-border bg-surface-2 p-3 text-muted" />
          <p className="mt-3 text-sm font-medium text-foreground">
            Nenhuma categoria {tab === 'EXPENSE' ? 'de saída' : 'de entrada'}.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden surface">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((cat, index) => renderCategory(cat, index))}
          </ul>
        </div>
      )}

      {modalOpen && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Editar categoria' : 'Nova categoria'}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="catName" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Nome <span className="text-rose-500">*</span><span className="sr-only"> (obrigatório)</span>
                </label>
                <input
                  id="catName"
                  type="text"
                  placeholder="Ex: Farmácia, Freelance..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  maxLength={40}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="catParent" className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Categoria pai
                </label>
                <Select
                  id="catParent"
                  value={newParentId}
                  onChange={setNewParentId}
                  placeholder="Nenhuma (categoria raiz)"
                  options={parentOptions}
                />
              </div>

              <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-2 p-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={newType === 'INCOME'}
                  onClick={() => { setNewType('INCOME'); setNewParentId('') }}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                    newType === 'INCOME'
                      ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
          <TrendingUp aria-hidden="true" className="h-4 w-4" />
                  Entrada
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={newType === 'EXPENSE'}
                  onClick={() => { setNewType('EXPENSE'); setNewParentId('') }}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                    newType === 'EXPENSE'
                      ? 'bg-surface font-semibold text-foreground shadow-card ring-1 ring-black/5 dark:bg-white/[0.08] dark:ring-white/10'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
          <TrendingDown aria-hidden="true" className="h-4 w-4" />
                  Saída
                </button>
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
                  {CATEGORY_ICONS.map((ic) => (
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
                {editing ? 'Salvar alterações' : 'Criar categoria'}
              </button>
            </form>
        </Modal>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Excluir categoria"
        message={`Tem certeza que deseja excluir a categoria "${confirmTarget?.name ?? ''}"? Essa ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
        onCancel={() => { setConfirmOpen(false); setConfirmTarget(null) }}
      />
    </div>
  )
}
