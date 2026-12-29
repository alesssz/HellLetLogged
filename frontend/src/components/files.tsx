'use client'

import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { buttonVariants } from './ui/button'

/** The whole page takes the files dropped on it. */
export function DropZone({ onFiles, children }: { onFiles: (files: File[]) => void, children: ReactNode }) {
  const [dragging, setDragging] = useState(false)
  return (
    <div
      className="relative flex flex-1 flex-col"
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        onFiles([...event.dataTransfer.files])
      }}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
    >
      {dragging && <div className="pointer-events-none absolute inset-3 z-1 rounded-2xl border-3 border-dashed border-primary" />}
      {children}
    </div>
  )
}

export function FileButton({ accept, multiple, secondary, onFiles, children }: {
  accept: string
  multiple?: boolean
  secondary?: boolean
  onFiles: (files: File[]) => void
  children: ReactNode
}) {
  return (
    <label className={cn(buttonVariants({ variant: secondary ? 'secondary' : 'default' }), 'relative self-start has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary')}>
      {children}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={({ target }) => {
          onFiles([...target.files ?? []])
          // Emptied, or the browser would say nothing when the same file is chosen again.
          target.value = ''
        }}
      />
    </label>
  )
}
