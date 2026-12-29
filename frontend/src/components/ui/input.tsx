import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn('h-11.5 w-full min-w-0 rounded-[10px] border border-input bg-background px-3 disabled:opacity-50', className)}
      {...props}
    />
  )
}
