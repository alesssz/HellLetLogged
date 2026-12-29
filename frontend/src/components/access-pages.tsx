import type { ReactNode } from 'react'
import { signOut } from '@/lib/sign-out'
import { Scene } from './scene'
import { Button } from './ui/button'

/** The pages of who is not in. */
export function LandscapePage({ time = 'night', ...scene }: { title: ReactNode, time?: 'dusk' | 'night', children: ReactNode }) {
  return <main className="flex flex-1"><Scene landscape={`beach-${time}`} className="max-w-none sm:px-[7vw] *:[h1]:max-w-[26rem]" {...scene} /></main>
}

export function Loading() {
  return <main className="flex flex-1 items-center justify-center text-muted-foreground">Loading…</main>
}

export function NotAMember({ email }: { email: string }) {
  return (
    <LandscapePage title="You are not on the list yet">
      <p>
        {'Only invited players can enter. Ask the administrator to add '}
        <strong className="wrap-anywhere">{email}</strong>
        , then try again.
      </p>
      <div className="flex flex-col gap-3">
        <Button onClick={() => location.reload()}>Try again</Button>
        <Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>
      </div>
    </LandscapePage>
  )
}

export function Failure({ message }: { message: string }) {
  return (
    <LandscapePage title="The app cannot be opened">
      <p role="alert">{message}</p>
      <Button onClick={() => location.reload()}>Try again</Button>
    </LandscapePage>
  )
}
