import { AlertDialog } from 'radix-ui'
import { Message } from '@/components/message'
import { Button } from './button'

/** The question of an `AlertDialog.Root`, with a way out as its first answer for the keyboard. */
export function Confirm({ title, text, error, yes, no, onYes }: { title: string, text: string, error?: string | null, yes: string, no: string, onYes: () => void }) {
  return (
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="fixed inset-0 z-20 bg-black/60" />
      <AlertDialog.Content className="fixed top-1/2 left-1/2 z-20 flex w-[min(26rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 rounded-2xl bg-card p-6">
        <AlertDialog.Title className="font-display text-3xl/none font-bold">{title}</AlertDialog.Title>
        <AlertDialog.Description className="text-muted-foreground">{text}</AlertDialog.Description>
        <Message error={error} />
        <div className="flex flex-wrap gap-3">
          <Button onClick={onYes}>{yes}</Button>
          <AlertDialog.Cancel asChild><Button variant="secondary">{no}</Button></AlertDialog.Cancel>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  )
}
