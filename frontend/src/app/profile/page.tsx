'use client'

import type { OwnProfile } from '@hell-let-logged/shared'
import { useState, type FormEvent } from 'react'
import { Avatar } from '@/components/avatar'
import { Message } from '@/components/message'
import { PageTitle } from '@/components/page-title'
import { useSession } from '@/components/session'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { TextField } from '@/components/ui/text-field'
import { api } from '@/lib/auth'
import { messageOf } from '@/lib/utils'

export default function ProfilePage() {
  const { profile, update } = useSession()
  const [name, setName] = useState(profile.name)
  const [sharesMatches, setSharesMatches] = useState(profile.sharesMatches)
  const [result, setResult] = useState<{ error?: string, success?: string }>({})
  const [busy, setBusy] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setResult({})
    try {
      update({ profile: await api<OwnProfile>('PATCH', '/me', { name, sharesMatches }) })
      setResult({ success: 'Saved' })
    } catch (error) {
      setResult({ error: messageOf(error) })
    }
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-5.5">
      <div className="flex items-center gap-5">
        <Avatar of={profile.name} className="size-16 font-display text-4xl sm:size-22 sm:text-5xl" />
        <PageTitle title={profile.name}>{profile.email}</PageTitle>
      </div>
      <Card>
        <form onSubmit={event => void save(event)} className="flex max-w-xl flex-col gap-6">
          <TextField id="name" label="Name" value={name} onChange={event => setName(event.target.value)} maxLength={60} required />
          <div className="flex items-start gap-4">
            <Switch id="sharing" checked={sharesMatches} onCheckedChange={setSharesMatches} aria-describedby="sharing-note" />
            <div>
              <Label htmlFor="sharing" className="text-lg/normal font-semibold text-foreground">Share my matches</Label>
              <p id="sharing-note" className="text-base text-muted-foreground">
                The other members see your name, your matches with the names of your opponents, your statistics, your hours and levels. They cannot change anything, nor read your notes.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button type="submit" disabled={busy}>Save</Button>
            <Message {...result} />
          </div>
        </form>
      </Card>
    </div>
  )
}
