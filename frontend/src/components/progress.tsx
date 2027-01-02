import { progressSchema, type Match, type Progress } from '@hell-let-logged/shared'
import { Accordion } from 'radix-ui'
import { useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/auth'
import { formatDate, formatNumber } from '@/lib/format'
import { usePlayer } from '@/lib/player'
import { daysTo, hoursADay, latestStep, parseHours, roleRows, type RoleRow } from '@/lib/progress'
import { cn, messageOf } from '@/lib/utils'
import { Message } from './message'
import { Section } from './sections'
import { useSession } from './session'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { DateField } from './ui/date-field'
import { Select } from './ui/select'
import { TextField } from './ui/text-field'
import { Unsaved } from './unsaved'

const HIGHEST = 10
const NO_LEVEL = '–'
const LEVELS = [NO_LEVEL, ...Array.from({ length: HIGHEST }, (_, index) => String(index + 1))]
/** As many columns as fit, filled from top to bottom. */
const ROWS = 'gap-x-14 @2xl:columns-2'
const ROW = 'break-inside-avoid border-b border-border'

/** Three things on a line, on a phone too. */
const FIELD = 'h-10 shrink-0 bg-position-[right_0.375rem_center] pr-6 pl-2 text-base'

const short = (date: string) => formatDate(date, { month: 'short' })

/** What no match tells, kept by the player: the hours played, and the level of each role. */
export function ProgressCard({ matches, hidden }: {
  matches: Match[]
  /** Out of sight, but with what is being typed. */
  hidden: boolean
}) {
  const { name, at } = usePlayer()
  const path = at('/progress')
  const [progress, setProgress] = useState<Progress>()
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    api<Progress>('GET', path).then(setProgress, (error: unknown) => setError(messageOf(error)))
  }, [path])

  if (!progress) return error && <Message error={error} />

  const empty = progress.startedOn === null && progress.hoursPlayed === null && !progress.roleLevels.length
  if (empty && name) return null
  return (
    <section aria-labelledby="progress" hidden={hidden}>
      <Card className="@container sm:p-8">
        <div className="mb-5 flex items-baseline justify-between gap-6">
          <h2 id="progress" className="font-display text-[26px]/[1.1] font-bold">Hours and levels</h2>
          {!editing && !empty && !name && <button type="button" className="cursor-pointer text-primary underline" onClick={() => setEditing(true)}>Edit</button>}
        </div>
        {editing
          ? (
              <Edit
                progress={progress}
                onCancel={() => setEditing(false)}
                onSaved={(saved) => {
                  setProgress(saved)
                  setEditing(false)
                }}
              />
            )
          : empty
            ? (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                  <p className="max-w-lg text-muted-foreground">Add when you started, the hours played and the level of each role.</p>
                  <Button onClick={() => setEditing(true)}>Add them</Button>
                </div>
              )
            : <Shown {...{ progress, matches }} />}
      </Card>
    </section>
  )
}

function Shown({ progress, matches }: { progress: Progress, matches: Match[] }) {
  const { lists } = useSession()
  const { startedOn, hoursPlayed, hoursOn, roleLevels } = progress
  const rows = roleRows(roleLevels, lists.role)
  const latest = latestStep(roleLevels)
  const level = Math.max(...matches.map(({ level }) => level ?? 0))
  const pace = hoursADay(progress)

  return (
    <>
      <dl className="mb-6 grid grid-cols-2 gap-x-5 gap-y-4 @lg:flex @lg:justify-between">
        <Figure name="Level">{level ? formatNumber(level) : '–'}</Figure>
        <Figure name="Hours played" note={hoursPlayed !== null && hoursOn && `on ${formatDate(hoursOn)}`}>{hoursPlayed === null ? '–' : formatNumber(hoursPlayed)}</Figure>
        <Figure name="Hours a day">{pace === null ? '–' : pace.toFixed(1)}</Figure>
        <Figure name="Playing since">{startedOn ? short(startedOn) : '–'}</Figure>
      </dl>
      <Accordion.Root type="single" collapsible className="border-t border-border">
        <Section
          title="Role levels"
          summary={(
            <span className="whitespace-normal">
              {`${rows.filter(({ level }) => level === HIGHEST).length} of ${rows.length} at level ${HIGHEST}.`}
              {latest?.reachedOn && ` Latest step: ${latest.role}, level ${latest.level} on ${formatDate(latest.reachedOn)}.`}
            </span>
          )}
        >
          <ul className={cn(ROWS, 'px-2')}>
            {rows.map(({ role, level, reachedOn }) => (
              <li key={role} className={cn(ROW, 'grid min-h-14 grid-cols-[1fr_auto_1.5rem] items-center gap-x-3 py-1.5 text-[17px]/tight @lg:grid-cols-[1fr_auto_1.5rem_6.75rem]')}>
                {role}
                <span aria-hidden className="flex gap-0.5">
                  {LEVELS.slice(1).map((step, index) => <span key={step} className={cn('h-3 w-2 rounded-xs', index < (level ?? 0) ? 'bg-primary' : 'bg-border')} />)}
                </span>
                <span className="text-right font-display text-[23px]/none font-bold">{level ?? '–'}</span>
                {reachedOn && (
                  <span className="text-base/tight @max-lg:col-span-full @lg:text-right">
                    {short(reachedOn)}
                    {startedOn && <span className="text-sm text-muted-foreground @max-lg:ml-2 @lg:block">{`after ${formatNumber(daysTo(reachedOn, startedOn))} days`}</span>}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      </Accordion.Root>
    </>
  )
}

function Figure({ name, note, children }: { name: string, note?: ReactNode, children: ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="font-display text-[38px]/none font-bold whitespace-nowrap @max-lg:text-[30px]/none">{children}</dd>
      {note && <dd className="text-sm text-muted-foreground">{note}</dd>}
    </div>
  )
}

function Edit({ progress, onCancel, onSaved }: { progress: Progress, onCancel: () => void, onSaved: (progress: Progress) => void }) {
  const { lists } = useSession()
  const [startedOn, setStartedOn] = useState(progress.startedOn)
  const [hours, setHours] = useState(String(progress.hoursPlayed ?? ''))
  const [rows, setRows] = useState(() => roleRows(progress.roleLevels, lists.role))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const today = new Date().toLocaleDateString('sv-SE')

  const change = (role: string, changes: Partial<RoleRow>) => setRows(rows.map(row => row.role === role ? { ...row, ...changes } : row))

  async function save() {
    const hoursPlayed = parseHours(hours)
    const typed = {
      startedOn,
      hoursPlayed,
      hoursOn: hoursPlayed === null ? null : hoursPlayed === progress.hoursPlayed ? progress.hoursOn : today,
      roleLevels: rows.filter(({ level }) => level !== null),
    }
    const { data, error } = progressSchema(lists).safeParse(typed)
    if (!data) return setError(error.issues.map(({ message }) => message).join('. '))
    setBusy(true)
    setError(null)
    try {
      onSaved(await api<Progress>('PUT', '/progress', data))
    } catch (error) {
      setError(messageOf(error))
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <Unsaved picture={<img src="/landscapes/forest-dusk.svg" alt="" />} text="The changes to your hours and levels are not saved yet." />
      <div className="mb-5 grid grid-cols-[10rem_1fr] gap-4 @lg:grid-cols-[12rem_10rem]">
        <DateField id="started-on" label="Playing since" value={startedOn ?? ''} onChoose={setStartedOn} />
        <TextField id="hours-played" label="Hours played" inputMode="decimal" autoComplete="off" value={hours} onChange={({ target }) => setHours(target.value)} />
      </div>
      <ul className={ROWS}>
        {rows.map(({ role, level, reachedOn }) => (
          <li key={role} className={cn(ROW, 'grid grid-cols-[1fr_8.25rem] items-center gap-2 py-1.5')}>
            <Select
              id={`level-${role}`}
              label={role}
              row
              options={LEVELS}
              value={String(level ?? NO_LEVEL)}
              className={cn(FIELD, 'w-14')}
              onChoose={(chosen) => {
                if (chosen === NO_LEVEL) change(role, { level: null, reachedOn: null })
                // A first level can be an old one. Another is most likely one just reached.
                else change(role, { level: Number(chosen), reachedOn: level === null ? null : today })
              }}
            />
            <DateField id={`reached-${role}`} label={`${role}, reached on`} hidden className={FIELD} disabled={level === null} value={reachedOn ?? ''} onChoose={reachedOn => change(role, { reachedOn })} />
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy}>Save</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Message error={error} />
      </div>
    </form>
  )
}
