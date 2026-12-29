import type { ReactNode } from 'react'

export function PageTitle({ title, children }: { title: string, children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h1 className="wrap-anywhere">{title}</h1>
      <p className="mt-1 wrap-anywhere text-muted-foreground">{children}</p>
    </div>
  )
}
