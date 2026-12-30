import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A landscape that fades into the page, with the title of what is below. */
export function Cover({ picture, className, children }: { picture: ReactNode, className: string, children: ReactNode }) {
  return (
    <section data-full className={cn('relative isolate flex items-end overflow-hidden *:[img]:absolute *:[img]:inset-0 *:[img]:-z-20 *:[img]:size-full *:[img]:object-cover *:[img]:object-[50%_60%] [&_h1]:text-[clamp(2.875rem,7vw,4.75rem)]', className)}>
      {picture}
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-background/15 via-background/60 to-background" />
      <div className="mx-auto flex w-full max-w-(--page) flex-wrap items-end justify-between gap-5 px-4 pt-16 sm:px-7">{children}</div>
    </section>
  )
}
