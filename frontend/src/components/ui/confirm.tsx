import { AlertDialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { Cover } from '@/components/cover'
import { Message } from '@/components/message'
import { Button } from './button'

/** The question of an `AlertDialog.Root`, below the landscape of what it is about. The main answer is the one that loses nothing. */
export function Confirm({ picture, title, text, error, yes, no, onYes }: {
  picture: ReactNode
  title: string
  text: string
  error?: string | null
  yes: string
  no: string
  onYes: () => void
}) {
  return (
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="fixed inset-0 z-20 bg-background/70 backdrop-blur-xs" />
      <AlertDialog.Content className="fixed inset-0 z-20 m-auto h-fit w-[min(29rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-background shadow-2xl shadow-black/60">
        <Cover picture={picture} className="min-h-44">
          <AlertDialog.Title className="font-display text-5xl/none font-extrabold text-balance">{title}</AlertDialog.Title>
        </Cover>
        <div className="flex flex-col gap-5 px-4 pt-2 pb-5 sm:px-7 sm:pb-7">
          <AlertDialog.Description>{text}</AlertDialog.Description>
          <Message error={error} />
          <div className="flex flex-wrap gap-3 *:flex-1">
            <AlertDialog.Cancel asChild><Button>{no}</Button></AlertDialog.Cancel>
            <Button variant="secondary" onClick={onYes}>{yes}</Button>
          </div>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  )
}
