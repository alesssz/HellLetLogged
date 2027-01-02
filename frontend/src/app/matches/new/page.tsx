'use client'

import { warningsFor, type Lists, type Match, type MatchSummary } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Loading } from '@/components/access-pages'
import { DropZone, FileButton } from '@/components/files'
import { everyMatch } from '@/components/history'
import { ImportMatches } from '@/components/import-matches'
import { MatchForm } from '@/components/match-form'
import { MatchQueue } from '@/components/match-queue'
import { MatchReview } from '@/components/match-review'
import { Message } from '@/components/message'
import { PageBar } from '@/components/page-bar'
import { PageTitle } from '@/components/page-title'
import { Beaten } from '@/components/records'
import { Actions, Scene } from '@/components/scene'
import { Screenshot, type Picture } from '@/components/screenshot'
import { useSession } from '@/components/session'
import { Button, buttonVariants } from '@/components/ui/button'
import { Unsaved } from '@/components/unsaved'
import { useWorkbook } from '@/components/workbook'
import { api } from '@/lib/auth'
import { completed, disagreements, EMPTY, matchFrom, ownerOf, suggested, valuesRead, type Field, type Shot, type Values } from '@/lib/draft'
import { EVERY_FIELD, groupsAfter } from '@/lib/groups'
import { read } from '@/lib/screenshots'
import { cn, messageOf } from '@/lib/utils'
import { areaOf } from '@/reader/layout'
import type { ScreenshotReading } from '@/reader/read-screenshot'

/** A match to record. An image without the Personal Stats is none: it goes with its match, or stays beside them all to copy from. */
interface Draft extends Shot {
  state: 'reading' | 'open' | 'saved' | 'other'
  url?: string
  /** Only what the player changed: the rest follows the screenshot and the matches already recorded. */
  typed: Partial<Values>
  seen: Field[]
}

const newDraft = (): Draft => ({ id: crypto.randomUUID(), state: 'open', takenAt: Date.now(), typed: {}, seen: [] })
const isMatch = ({ state }: Draft) => state !== 'other'
const isBlank = ({ state, url, typed }: Draft) => state === 'open' && !url && !Object.keys(typed).length

/** Swedish writes dates as the form does, and here in the player's own time zone. */
const dayOf = (time: number) => new Date(time).toLocaleDateString('sv-SE')

/** The others are the images that go with it. */
function contentsOf({ reading, typed, takenAt, seen }: Draft, others: Draft[], matches: MatchSummary[], lists: Lists) {
  const showing = <Screen extends ScreenshotReading['screen']>(screen: Screen) =>
    others.map(({ reading }) => reading).find((other): other is Extract<ScreenshotReading, { screen: Screen }> => other?.screen === screen)
  const found = reading?.screen === 'stats'
    ? valuesRead({ stats: reading, scoreboard: showing('scoreboard'), experience: showing('experience') }, lists, matches)
    : undefined
  return {
    found,
    values: completed({ ...EMPTY, date: dayOf(takenAt), ...suggested(matches), ...found?.values, ...typed }),
    unseen: found?.toCheck.filter(field => !seen.includes(field)) ?? [],
  }
}

export default function NewMatchesPage() {
  const { lists } = useSession()
  const [matches, setMatches] = useState<MatchSummary[]>()
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [chosen, setChosen] = useState<string>()
  const [reviewing, setReviewing] = useState(false)
  const [field, setField] = useState<Field | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [recorded, setRecorded] = useState<Match[]>([])
  const [history, setHistory] = useState<Match[]>()

  const load = useCallback(() => {
    api<MatchSummary[]>('GET', '/matches').then(setMatches, (error: unknown) => setError(messageOf(error)))
  }, [])
  useEffect(load, [load])
  const excel = useWorkbook(load)

  const started = recorded.length > 0
  useEffect(() => {
    // Without it only the notice of the records is missing: the matches are saved.
    if (started) everyMatch('/matches/all').then(setHistory, () => undefined)
  }, [started])

  const change = (id: string, changes: (draft: Draft) => Partial<Draft>) =>
    setDrafts(all => all.map(draft => draft.id === id ? { ...draft, ...changes(draft) } : draft))

  /** Tells the files apart: a workbook is imported, images are read. */
  async function add(files: File[]) {
    if (excel.busy) return
    // By its name: the type can be missing.
    const workbook = files.find(({ name }) => name.toLowerCase().endsWith('.xlsx'))
    if (workbook) void excel.open(workbook)
    else excel.close()
    const images = files.filter(({ type }) => type.startsWith('image/')).toSorted((a, b) => a.lastModified - b.lastModified)
    const added = images.map(file => ({ file, draft: { ...newDraft(), state: 'reading' as const, takenAt: file.lastModified, url: URL.createObjectURL(file) } }))
    setDrafts(all => [...all, ...added.map(({ draft }) => draft)])
    setError(files.length > images.length + (workbook ? 1 : 0) ? 'Only screenshots and Excel workbooks can be read here, one workbook at a time' : null)
    for (const { file, draft } of added) {
      try {
        const reading = await read(file)
        // A form opened by hand, still untouched, gives way to the match it was waiting for.
        if (reading?.screen === 'stats') setDrafts(all => all.filter(draft => !isBlank(draft)))
        change(draft.id, () => reading ? { state: reading.screen === 'stats' ? 'open' : 'other', reading } : { state: 'other' })
      } catch {
        setError('Some images could not be read. Enter their matches by hand')
        change(draft.id, () => ({ state: 'other' }))
      }
    }
    setDrafts(all => all.length && !all.some(isMatch) ? [...all, newDraft()] : all)
  }

  /** The cursor starts from the field, if there is one. */
  function show(id: string | undefined, reviewing = false, field: Field | null = null) {
    setChosen(id)
    setReviewing(reviewing)
    setField(field)
    scrollTo({ top: 0 })
  }

  function enterByHand() {
    const draft = newDraft()
    setDrafts(all => [...all, draft])
    show(draft.id)
  }

  if (!matches) {
    return (
      <>
        <PageBar />
        {error ? <Message error={error} /> : <Loading />}
      </>
    )
  }

  const queue = drafts.filter(isMatch)
  const open = queue.filter(({ state }) => state !== 'saved')
  const saved = queue.length - open.length
  const current = open.find(({ id }) => id === chosen) ?? open[0]
  const unsaved = open.filter(draft => !isBlank(draft)).length
  const guard = unsaved > 0 && (
    <Unsaved
      picture={<img src="/landscapes/forest-dusk.svg" alt="" />}
      text={unsaved === 1 ? '1 match is not saved yet.' : `${unsaved} matches are not saved yet.`}
    />
  )
  const message = <Message error={excel.error ?? error} success={excel.busy ?? (drafts.length && !queue.length ? 'Reading…' : null)} />
  const beaten = history && recorded.map(match => <Beaten key={match.match} match={match} matches={[...history, ...recorded]} />)
  const buttons = (secondary: boolean) => (
    <Actions>
      <FileButton accept="image/*" multiple secondary={secondary} onFiles={files => void add(files)}>{secondary ? 'Add screenshots' : 'Choose screenshots'}</FileButton>
      <FileButton accept=".xlsx" secondary onFiles={files => void add(files)}>Import from Excel</FileButton>
      <Button variant="secondary" onClick={enterByHand}>Enter by hand</Button>
    </Actions>
  )

  if (excel.workbook) {
    const { workbook } = excel
    return (
      <DropZone onFiles={files => void add(files)}>
        {guard}
        <ImportMatches
          key={workbook.id}
          workbook={workbook}
          message={message}
          busy={Boolean(excel.busy)}
          onChoose={files => void add(files)}
          onSave={answers => void excel.save(workbook, answers)}
          onBack={excel.close}
        />
      </DropZone>
    )
  }

  if (!current) {
    return (
      <DropZone onFiles={files => void add(files)}>
        <PageBar />
        {saved
          ? (
              <Scene landscape="beach-dusk" title={saved === 1 ? 'Match saved' : `${saved} matches saved`}>
                <Link href="/matches" className={buttonVariants({ className: 'self-start' })}>See your matches</Link>
                {message}
                {buttons(true)}
                {beaten}
              </Scene>
            )
          : (
              <Scene landscape="forest-dusk" title="Add your matches">
                <p>Drop your files anywhere here: screenshots of Personal Stats, scoreboard and experience, for as many matches as you like, or the Excel workbook with your history.</p>
                <p className="text-muted-foreground">Screenshots are read on your computer, and never leave it. A workbook is shown before anything is saved.</p>
                {message}
                {buttons(false)}
              </Scene>
            )}
      </DropZone>
    )
  }

  const { id, state, url, takenAt } = current
  const owned = Object.groupBy(drafts, draft => ownerOf(draft, drafts, lists) ?? '')
  const others = owned[id] ?? []
  const { found, values, unseen } = contentsOf(current, others, matches, lists)
  const groups = found ? groupsAfter(found) : EVERY_FIELD
  const reviewed = reviewing ? matchFrom(values, lists).data : undefined
  const warnings = disagreements(values, found?.values ?? {})
  const next = [...open.slice(open.indexOf(current) + 1), ...open].find(draft => draft.id !== id)
  const unknown = (owned[''] ?? []).filter(draft => !isMatch(draft))
    .toSorted((a, b) => Math.abs(a.takenAt - takenAt) - Math.abs(b.takenAt - takenAt))
  const pictures: Picture[] = [
    ...url ? [{ url, name: 'Personal Stats', areaOf }] : [],
    ...others.flatMap(({ url = '', reading }) => reading && reading.screen !== 'stats'
      ? [{ url, name: reading.screen === 'scoreboard' ? 'Scoreboard' : 'Experience', areaOf: (field: Field) => reading.areas[field] ?? null }]
      : []),
    ...unknown.map(({ url = '' }, index) => ({ url, name: `Other image ${index + 1}` })),
  ]

  async function save(match: Match) {
    // The review has shown the warnings.
    await api('POST', '/matches?confirmed=true', match)
    setMatches((all = []) => [match, ...all].toSorted((a, b) => b.match - a.match))
    setRecorded(all => [...all, match])
    change(id, () => ({ state: 'saved' }))
    show(next?.id)
  }

  return (
    <DropZone onFiles={files => void add(files)}>
      <PageBar />
      {guard}
      <div data-wide={pictures.length ? '' : undefined} className="flex flex-col gap-5.5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageTitle title={drafts.length > 1 || url ? 'New matches' : 'New match'}>
            {pictures.length ? `${saved} of ${queue.length} saved. The screenshots stay on your computer.` : 'Leave empty what you do not know: empty is not zero.'}
          </PageTitle>
          {buttons(true)}
        </div>
        {message}
        {beaten?.at(-1)}
        {queue.length > 1 && (
          <MatchQueue
            current={id}
            onChoose={show}
            matches={queue.map((draft) => {
              const { found, values, unseen } = contentsOf(draft, owned[draft.id] ?? [], matches, lists)
              const waiting = draft.reading ? unseen.length ? `${unseen.length} to check` : 'Ready' : 'By hand'
              return {
                id: draft.id,
                map: values.map || (found?.choices.map?.[0] ?? ''),
                saved: draft.state === 'saved',
                state: draft.state === 'open' ? waiting : draft.state === 'saved' ? 'Saved' : 'Reading…',
              }
            })}
          />
        )}
        <div key={id} className={cn(pictures.length && ['grid gap-6', reviewed ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]' : 'lg:grid-cols-[minmax(0,1.35fr)_minmax(24rem,1fr)]'])}>
          {pictures.length > 0 && <Screenshot pictures={pictures} field={field} />}
          {state === 'reading'
            ? <p role="status" className="text-muted-foreground">Reading the screenshot…</p>
            : reviewed
              ? (
                  <MatchReview
                    values={values}
                    warnings={[...warnings, ...warningsFor(reviewed, matches)]}
                    unseen={unseen}
                    saveLabel={next ? 'Save and go to the next' : 'Save the match'}
                    onSave={() => save(reviewed)}
                    onCorrect={field => show(id, false, field)}
                    onEnter={setField}
                  />
                )
              : (
                  <MatchForm
                    values={values}
                    groups={groups}
                    choices={found?.choices}
                    unlisted={found?.unlisted}
                    warnings={warnings}
                    marked={unseen}
                    first={field ?? (found ? groups[0]?.fields[0] : 'map')}
                    actions={next && <Button variant="secondary" onClick={() => show(next.id)}>Skip</Button>}
                    onEdit={(field, text) => change(id, ({ typed }) => ({ typed: { ...typed, [field]: text } }))}
                    onReview={() => show(id, true)}
                    onEnter={setField}
                    onLeave={field => change(id, ({ seen }) => ({ seen: [...seen, field] }))}
                  />
                )}
        </div>
      </div>
    </DropZone>
  )
}
