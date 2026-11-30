export default function Avatar({
  name,
  image,
  className = 'h-9 w-9 text-sm',
}: {
  name?: string | null
  image?: string | null
  className?: string
}) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- avatares são data URLs ou imagens remotas
      <img
        src={image}
        alt={name ?? 'Avatar'}
        referrerPolicy="no-referrer"
        className={`shrink-0 rounded-full object-cover ring-2 ring-surface ${className}`}
      />
    )
  }

  const initials = name
    ? name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?'

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 font-semibold text-white ring-2 ring-surface ${className}`}
    >
      {initials}
    </div>
  )
}
