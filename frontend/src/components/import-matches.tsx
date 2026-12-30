import type { ImportNote, ImportReport, NumberClash } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { ClashQuestion } from '@/components/clash-question'
import { Cover } from '@/components/cover'
import { DateQuestion } from '@/components/date-question'
import { FileButton } from '@/components/files'
import { PageBar } from '@/components/page-bar'
import { Actions, Scene } from '@/components/scene'
import { useSession } from '@/components/session'
import { Button, buttonVariants } from '@/components/ui/button'
import type { Workbook } from '@/components/workbook'
import { formatCount, formatDate, formatList, formatNumber, formatValue, nameOf } from '@/lib/format'

const matchCount = (amount: number, kind = '') => formatCount(amount, `${kind}match`, `${kind}matches`)

/** Shows what is in a workbook, asks what only the player knows, and tells how the import went. */
export function ImportMatches({ workbook: { report, imported }, message, busy, onChoose, onSave, onBack }: {
  workbook: Workbook
  message: ReactNode
  busy: boolean
  onChoose: (files: File[]) => void
  onSave: (answers: URLSearchParams) => void
  onBack: () => void
}) {
  const [keepDates, setKeepDates] = useState<number[]>([])
  const [moving, setMoving] = useState(true)
  if (imported) return <Done report={report} moved={moving ? report.clashes : []} onBack={onBack} />

  const keep = (matches: number[], written: boolean) =>
    setKeepDates([...keepDates.filter(match => !matches.includes(match)), ...written ? matches : []])

  function save() {
    const answers = new URLSearchParams()
    if (keepDates.length) answers.set('keepDates', keepDates.join(','))
    if (moving) answers.set('moveClashes', 'true')
    onSave(answers)
  }

  const news = answered(report, moving)
  return (
    <>
      <PageBar busy={busy} back={{ to: 'Add matches', onClick: onBack }}>
        <FileButton accept=".xlsx" secondary onFiles={onChoose}>Choose another</FileButton>
      </PageBar>
      {hasNews(news)
        ? (
            <Cover picture={<img src="/landscapes/ruins-day.svg" alt="" />} className="min-h-55">
              <div className="flex-1 basis-80">
                <h1>{matchCount(news.added, 'new ')}</h1>
                <p className="mt-1.5">{summaryOf(news)}</p>
                {message}
              </div>
              {!busy && <Button onClick={save}>{news.added ? `Import ${matchCount(news.added)}` : 'Import'}</Button>}
            </Cover>
          )
        : (
            <Scene landscape="snow-day" title="Nothing new here">
              <p>{summaryOf(news)}</p>
              {message}
              {!busy && <Link href="/matches" className={buttonVariants({ className: 'self-start' })}>See your matches</Link>}
            </Scene>
          )}
      <Findings report={report} keepDates={keepDates} onKeep={keep} moving={moving} onMove={setMoving} />
    </>
  )
}

const hasNews = ({ added, beside }: ImportReport) => added > 0 || beside.added.length > 0

/** The preview counts on moving the clashes: without, those that would go after the file's last match let none of its own in. */
function answered(report: ImportReport, moving: boolean): ImportReport {
  if (moving) return report
  const added = report.added - report.clashes.filter(({ moveTo }) => moveTo > report.lastMatch).length
  return { ...report, added, period: added ? report.period : null }
}

function between({ period }: ImportReport): string {
  if (!period) return ''
  const [from, to] = [formatDate(period.from), formatDate(period.to)]
  return from === to ? `on ${from}` : `from ${from} to ${to}`
}

function Done({ report, moved, onBack }: { report: ImportReport, moved: NumberClash[], onBack: () => void }) {
  return (
    <>
      <PageBar />
      <Scene landscape="beach-dusk" title={report.alreadyHere ? 'You are up to date' : 'Your history is in'}>
        <p role="status">{`${matchCount(report.added)} imported${report.period ? `, ${between(report)}` : ''}.`}</p>
        {moved.map(({ here, moveTo }) => <p key={moveTo}>{`Match ${here.match} is now match ${moveTo}.`}</p>)}
        <Actions>
          <Link href="/matches" className={buttonVariants()}>See your matches</Link>
          <Button variant="secondary" onClick={onBack}>Add more</Button>
        </Actions>
      </Scene>
    </>
  )
}

function summaryOf(report: ImportReport): string {
  const { alreadyHere, beside } = report
  const adds = [between(report), beside.added.length ? `with ${formatList(beside.added).toLowerCase()}` : ''].filter(Boolean).join(', ')
  return [
    adds && `${adds.replace(/^./, first => first.toUpperCase())}.`,
    alreadyHere > 0 && `${matchCount(alreadyHere)} of this workbook ${alreadyHere === 1 ? 'is' : 'are'} already in the app.`,
  ].filter(Boolean).join(' ')
}

/** What deserves a look, from what needs an answer to what is only good to know. */
function Findings({ report: { unlisted, suspiciousDates, refused, differences, beside, impossible, corrected, clashes }, keepDates, onKeep, moving, onMove }: {
  report: ImportReport
  keepDates: number[]
  onKeep: (matches: number[], written: boolean) => void
  moving: boolean
  onMove: (moving: boolean) => void
}) {
  const { profile } = useSession()
  const unanswerable = suspiciousDates.filter(({ suggested }) => !suggested)
  const differing = [
    ...differences.map(({ match, field, here, file }) => ({
      where: `Match ${match}`, message: `${nameOf(field)}: ${formatValue(field, here)} here, ${formatValue(field, file)} in the file`,
    })),
    ...beside.differences.map(message => ({ where: 'Beside', message })),
  ]
  const questions = Object.values(Object.groupBy(
    suspiciousDates.filter(({ suggested }) => suggested), ({ written, before }) => `${written} ${before?.match}`,
  ))
  return (
    <div className="mx-auto flex w-full max-w-(--page) flex-col gap-10 px-4 pt-10 pb-14 not-has-[legend,summary]:hidden sm:px-7">
      {clashes.length > 0 && <ClashQuestion clashes={clashes} moving={moving} onMove={onMove} />}
      {questions.map((doubts = []) => {
        const [doubt] = doubts
        const matches = doubts.map(({ match }) => match)
        return doubt?.suggested && (
          <DateQuestion
            key={doubt.match}
            doubt={doubt}
            matches={matches}
            suggested={doubt.suggested}
            kept={keepDates.includes(doubt.match)}
            onKeep={written => onKeep(matches, written)}
          />
        )
      })}
      {unlisted.length > 0 && (
        <section>
          <h2 className="font-display text-[26px]/[1.1] font-bold">{`${formatCount(unlisted.length, 'name')} not in the lists`}</h2>
          <p className="mt-1 text-muted-foreground">
            {'Their matches are left out. Correct a typo in the workbook, or have the name added to the lists, and choose the workbook again. '}
            {profile.isAdmin && <Link href="/lists" className="text-primary underline">Open Roles and maps</Link>}
          </p>
          <ul className="mt-3">
            {unlisted.map(({ list, name, matches }) => (
              <li key={list + name} className="flex gap-4 py-1.5">
                <span className="w-28 shrink-0 text-muted-foreground">{nameOf(list)}</span>
                <span className="flex-1 wrap-anywhere">{name}</span>
                <span className="text-muted-foreground">{matchCount(matches)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="divide-y divide-border empty:hidden">
        <Notes title={`${matchCount(refused.length)} left out`} notes={refused} />
        <Notes
          title={`${formatCount(unanswerable.length, 'date')} out of order`}
          about="Imported as written."
          notes={unanswerable.map(({ match, written }) => ({ where: `Match ${match}`, message: formatDate(written) }))}
        />
        <Notes title={`${formatCount(differing.length, 'value')} different from the app`} about="What is in the app stays as it is." notes={differing} />
        <Notes title={formatCount(impossible.length, 'impossible value')} about="Imported as written." notes={impossible} />
        <Notes title={`${formatCount(corrected.length, 'value')} corrected`} notes={corrected} />
      </div>
    </div>
  )
}

const MOST_NOTES = 50

function Notes({ title, about, notes }: { title: string, about?: string, notes: ImportNote[] }) {
  if (!notes.length) return null
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-[26px]/[1.1] font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <img src="/chevron.svg" alt="" className="size-5 group-open:rotate-180" />
      </summary>
      {about && <p className="mb-1 text-muted-foreground">{about}</p>}
      <ul className="pb-4">
        {notes.slice(0, MOST_NOTES).map(({ where, message }) => (
          <li key={where + message} className="flex gap-x-4 py-1.5 max-sm:flex-col">
            <span className="w-28 shrink-0 text-muted-foreground">{where}</span>
            <span className="wrap-anywhere">{message}</span>
          </li>
        ))}
      </ul>
      {notes.length > MOST_NOTES && <p className="pb-4 text-muted-foreground">{`And ${formatNumber(notes.length - MOST_NOTES)} more.`}</p>}
    </details>
  )
}
