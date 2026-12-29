'use client'

import type { MatchSummary } from '@hell-let-logged/shared'
import { useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { Message } from '@/components/message'
import { Scene } from '@/components/scene'
import { useSession } from '@/components/session'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/text-field'
import { api } from '@/lib/auth'
import { lastExported, markExported } from '@/lib/exported'
import { formatCount, formatNumber } from '@/lib/format'
import { messageOf } from '@/lib/utils'

function download(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

export default function ExportPage() {
  const { profile } = useSession()
  const [matches, setMatches] = useState<MatchSummary[]>()
  const [from, setFrom] = useState(() => String(lastExported(profile.id) + 1))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api<MatchSummary[]>('GET', '/matches').then(setMatches, (error: unknown) => setError(messageOf(error)))
  }, [])

  if (!matches) return error ? <Message error={error} /> : <Loading />

  const last = matches[0]?.match ?? 0
  const chosen = matches.filter(({ match }) => match >= Number(from)).length

  async function send(first: number) {
    setBusy(true)
    setError(null)
    try {
      download(await api<Blob>('GET', `/export?from=${first}`), `Hell Let Logged ${first ? `${first}-${last}` : 'all matches'}.xlsx`)
      markExported(profile.id, last)
    } catch (error) {
      setError(messageOf(error))
    }
    setBusy(false)
  }

  return (
    <Scene landscape="bridge-day" title="Take your matches to Excel">
      <p>Open the file, copy its rows without the header, and paste them below the last row of your workbook. The columns are the same, in the same order.</p>
      <TextField id="from" label="From match" inputMode="numeric" value={from} onChange={event => setFrom(event.target.value)} />
      <Message error={error} success={chosen ? null : 'No match from this one on.'} />
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy || !chosen} onClick={() => void send(Number(from))}>{`Export ${formatCount(chosen, 'match', 'matches')}`}</Button>
        {chosen < matches.length && <Button variant="secondary" disabled={busy} onClick={() => void send(0)}>{`Export all ${formatNumber(matches.length)}`}</Button>}
      </div>
    </Scene>
  )
}
