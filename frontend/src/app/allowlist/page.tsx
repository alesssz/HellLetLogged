'use client'

import type { AllowlistEntry } from '@hell-let-logged/shared'
import { useEffect, useState, type FormEvent } from 'react'
import { Avatar } from '@/components/avatar'
import { Message } from '@/components/message'
import { PageTitle } from '@/components/page-title'
import { ROW, Rows, RowText } from '@/components/rows'
import { useSession } from '@/components/session'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/auth'
import { messageOf } from '@/lib/utils'

export default function AllowlistPage() {
  const { profile } = useSession()
  return (
    <div className="flex flex-col gap-5.5">
      <PageTitle title="Allowlist">
        {profile.isAdmin
          ? 'Who can enter, by the email of their Google account. Removing one takes effect at once; their matches are kept.'
          : 'Only the administrator can see this page.'}
      </PageTitle>
      {profile.isAdmin && <Allowlist ownEmail={profile.email} />}
    </div>
  )
}

const listEmails = () => api<AllowlistEntry[]>('GET', '/allowlist')

function Allowlist({ ownEmail }: { ownEmail: string }) {
  const [entries, setEntries] = useState<AllowlistEntry[]>()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    listEmails().then(setEntries, (error: unknown) => setError(messageOf(error)))
  }, [])

  async function change(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setEntries(await listEmails())
    } catch (error) {
      setError(messageOf(error))
    }
    setBusy(false)
  }

  function add(event: FormEvent) {
    event.preventDefault()
    void change(async () => {
      await api('POST', '/allowlist', { email })
      setEmail('')
    })
  }

  return (
    <>
      <form onSubmit={add} className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <div className="flex gap-3">
          <Input id="email" type="email" value={email} onChange={event => setEmail(event.target.value)} required />
          <Button type="submit" disabled={busy}>Add</Button>
        </div>
        <Message error={error} />
      </form>
      {entries && (
        <Rows>
          {entries.map(({ email }) => (
            <li key={email} className={ROW}>
              <Avatar of={email} className="size-14 font-display text-3xl sm:size-15" />
              <RowText title={email}>{email === ownEmail && 'You'}</RowText>
              {email !== ownEmail && (
                <Button variant="secondary" disabled={busy} onClick={() => void change(() => api('DELETE', `/allowlist/${encodeURIComponent(email)}`))}>
                  Remove
                </Button>
              )}
            </li>
          ))}
        </Rows>
      )}
    </>
  )
}
