// Marca do app: selo violeta com uma linha de tendência subindo.
export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-gradient-to-br from-brand-500 via-brand-600 to-fuchsia-600 shadow-[0_1px_0_rgb(255_255_255/0.25)_inset,0_4px_12px_-2px_rgb(124_58_237/0.5)]">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px] text-white">
          <path
            d="M4 16.5 9 11l3.5 3.5L20 7M15 7h5v5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-tight text-foreground">
          Gestor <span className="text-brand-600 dark:text-brand-400">Financeiro</span>
        </span>
      )}
    </span>
  )
}
