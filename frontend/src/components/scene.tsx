import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A landscape as wide as the page, darker behind the text. */
export function Scene({ landscape, title, className, children }: { landscape: string, title: ReactNode, className?: string, children: ReactNode }) {
  return (
    <section data-full className="relative isolate flex min-h-110 flex-1 items-center overflow-hidden py-12">
      <img src={`/landscapes/${landscape}.svg`} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-background/70 sm:bg-transparent sm:bg-linear-to-r sm:from-background/95 sm:via-background/60 sm:to-transparent" />
      <div className={cn('mx-auto flex w-full max-w-(--page) flex-col gap-5 px-6 *:max-w-[26rem] sm:px-7 *:[h1]:max-w-none', className)}>
        <h1 className="text-[clamp(3.5rem,9vw,6.5rem)]/[0.86] text-balance">{title}</h1>
        {children}
      </div>
    </section>
  )
}

/** The buttons of a scene, in a row as long as they need. */
export function Actions({ children }: { children: ReactNode }) {
  return <div className="flex max-w-none! flex-wrap gap-3">{children}</div>
}
