import { useState } from 'react'
import { api } from '@/lib/auth'
import { formatCount } from '@/lib/format'
import { clanOf, opponentsOf, tagsSeen } from '@/lib/opponents'
import { messageOf } from '@/lib/utils'
import { CHIP } from './filters'
import { useHistory } from './history'
import { Message } from './message'
import { Button } from './ui/button'
import { Input } from './ui/input'

const LISTED = 6

/** The tags the player follows: one more, or one less, whatever the filters leave. */
export function ClanTags({ tags, onChange }: { tags: string[], onChange: () => Promise<void> }) {
  const opponents = opponentsOf(useHistory())
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const tag = typed.trim()
  const seen = tagsSeen(opponents, tags)

  async function save(...request: Parameters<typeof api>) {
    setBusy(true)
    setError(null)
    try {
      await api(...request)
      await onChange()
      setTyped('')
    } catch (error) {
      setError(messageOf(error))
    }
    setBusy(false)
  }
  const follow = (tag: string) => void save('POST', '/clans', { tag })

  function found(): string {
    if (!tag) return 'It counts as a word of its own, in capitals or not. Recruits often add an r: [ABCr] is of ABC.'
    const names = clanOf(tag, opponents).players.map(({ name }) => name)
    if (!names.length) return 'In no nickname so far.'
    return `In ${formatCount(names.length, 'nickname')}: ${names.slice(0, LISTED).join(', ')}${names.length > LISTED ? '…' : ''}`
  }

  return (
    <div className="flex flex-col gap-4 border-t border-border px-4 py-5 sm:px-8">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          follow(tag)
        }}
      >
        <div className="flex gap-3">
          <Input aria-label="New tag" placeholder="New tag" value={typed} maxLength={30} required autoComplete="off" className="max-w-64" onChange={event => setTyped(event.target.value)} />
          <Button type="submit" disabled={busy}>Follow</Button>
        </div>
        <p className="mt-1.5 text-base text-muted-foreground wrap-anywhere">{found()}</p>
        <Message error={error} />
      </form>
      {seen.length > 0 && (
        <section aria-label="Seen in the nicknames">
          <h3 className="mb-2 font-display text-[22px]/tight font-bold">Seen in the nicknames</h3>
          <div className="flex flex-wrap gap-1.5">
            {seen.map(({ tag, players }) => (
              <button key={tag} type="button" disabled={busy} aria-label={`Follow ${tag}, ${formatCount(players, 'player')}`} className={CHIP} onClick={() => follow(tag)}>
                {`+ ${tag} `}
                <span className="text-sm opacity-75">{players}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {tags.length > 0 && (
        <section aria-label="Followed">
          <h3 className="mb-2 font-display text-[22px]/tight font-bold">Followed</h3>
          <div className="flex flex-wrap gap-1.5">
            {tags.map(tag => <button key={tag} type="button" disabled={busy} aria-label={`Stop following ${tag}`} className={CHIP} onClick={() => void save('DELETE', `/clans/${encodeURIComponent(tag)}`)}>{`${tag} ×`}</button>)}
          </div>
        </section>
      )}
    </div>
  )
}
