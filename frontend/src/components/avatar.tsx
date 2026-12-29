import { cn } from '@/lib/utils'

/** The initial of a name or an email, which is always written beside it. */
export function Avatar({ of, className }: { of: string, className?: string }) {
  // Spread, as an emoji or a rare letter takes two units of the string.
  const [initial = ''] = [...of.trim()]
  return (
    <span aria-hidden className={cn('grid size-11 shrink-0 place-items-center rounded-full bg-raised font-semibold', className)}>
      {initial.toUpperCase()}
    </span>
  )
}
