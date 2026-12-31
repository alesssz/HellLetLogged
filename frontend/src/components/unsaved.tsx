import { AlertDialog } from 'radix-ui'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { Confirm } from './ui/confirm'

/** While it is on the page, leaving asks first. Next.js has no way to stop its own navigation, so the links are stopped before it sees the click. */
export function Unsaved({ picture, text }: { picture: ReactNode, text: string }) {
  const router = useRouter()
  const [leaving, setLeaving] = useState<string | null>(null)

  useEffect(() => {
    const follow = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest('a')
      const elsewhere = event.ctrlKey || event.metaKey || event.shiftKey
      if (!link || link.target || elsewhere || link.pathname === location.pathname) return
      event.preventDefault()
      event.stopPropagation()
      setLeaving(link.pathname)
    }
    const close = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('click', follow, true)
    addEventListener('beforeunload', close)
    return () => {
      removeEventListener('click', follow, true)
      removeEventListener('beforeunload', close)
    }
  }, [])

  return (
    <AlertDialog.Root open={leaving !== null} onOpenChange={() => setLeaving(null)}>
      <Confirm picture={picture} title="Leave without saving?" text={text} yes="Leave" no="Stay" onYes={() => router.push(leaving ?? '/')} />
    </AlertDialog.Root>
  )
}
