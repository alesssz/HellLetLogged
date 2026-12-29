'use client'

import { MAX_WORKBOOK_BYTES, WORKBOOK_TYPE, type ImportNote, type ImportReport, type NumberClash } from '@hell-let-logged/shared'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { ClashQuestion } from '@/components/clash-question'
import { DateQuestion } from '@/components/date-question'
import { DropZone, FileButton } from '@/components/files'
import { Message } from '@/components/message'
import { Scene } from '@/components/scene'
import { useSession } from '@/components/session'
import { Button, buttonVariants } from '@/components/ui/button'
import { api } from '@/lib/auth'
import { markExported } from '@/lib/exported'
import { formatCount, formatDate, formatList, formatNumber, formatValue, nameOf } from '@/lib/format'
import { messageOf } from '@/lib/utils'

const matchCount = (amount: number, kind = '') => formatCount(amount, `${kind}match`, `${kind}matches`)

export default function ImportPage() {
  const { profile } = useSession()
  const [file, setFile] = useState<Blob>()
  const [report, setReport] = useState<ImportReport>()
  const [keepDates, setKeepDates] = useState<number[]>([])
  const [moving, setMoving] = useState(true)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  async function send(path: string, workbook: Blob, imported: boolean) {
    setBusy(imported ? 'Saving…' : 'Reading the workbook…')
    setError(null)
    try {
      const report = await api<ImportReport>('POST', path, workbook)
      if (imported) markExported(profile.id, report.lastMatch)
      setReport(report)
      setDone(imported)
    } catch (error) {
      setError(messageOf(error))
    }
    setBusy(null)
  }

  function choose([chosen]: File[]) {
    if (!chosen || busy) return
    setReport(undefined)
    setKeepDates([])
    setMoving(true)
    setDone(false)
    if (chosen.size > MAX_WORKBOOK_BYTES) {
      setError(`The file is larger than ${MAX_WORKBOOK_BYTES / 1e6} MB, the most that can be sent. Copy the newest matches into a smaller one.`)
      return
    }
    // Not every system knows the type of an Excel file.
    const workbook = new Blob([chosen], { type: WORKBOOK_TYPE })
    setFile(workbook)
    void send('/import/preview', workbook, false)
  }

  const keep = (matches: number[], written: boolean) =>
    setKeepDates([...keepDates.filter(match => !matches.includes(match)), ...written ? matches : []])

  function save() {
    const answers = new URLSearchParams()
    if (keepDates.length) answers.set('keepDates', keepDates.join(','))
    if (moving) answers.set('moveClashes', 'true')
    if (file) void send(`/import?${answers}`, file, true)
  }

  const news = report && answered(report, moving)
  const state = <Message error={error} success={busy} />
  return (
    <DropZone onFiles={choose}>
      {!report && (
        <Scene landscape="steppe-dawn" title="Bring your matches in">
          <p>Drop your Excel workbook anywhere here. You see what is in it before anything is saved.</p>
          {state}
          {!busy && <FileButton accept=".xlsx" onFiles={choose}>Choose a workbook</FileButton>}
        </Scene>
      )}
      {report && done && <Done report={report} moved={moving ? report.clashes : []} />}
      {report && news && !done && (
        <>
          <Summary report={news}>
            {state}
            {!busy && (
              <div className="flex flex-wrap gap-3">
                {hasNews(news)
                  ? (
                      <Button onClick={save}>
                        {news.added ? `Import ${matchCount(news.added)}` : 'Import'}
                      </Button>
                    )
                  : <Link href="/matches" className={buttonVariants()}>See your matches</Link>}
                <FileButton accept=".xlsx" secondary onFiles={choose}>Choose another</FileButton>
              </div>
            )}
          </Summary>
          <Findings report={report} keepDates={keepDates} onKeep={keep} moving={moving} onMove={setMoving} />
        </>
      )}
    </DropZone>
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

function Done({ report, moved }: { report: ImportReport, moved: NumberClash[] }) {
  return (
    <Scene landscape="beach-dusk" title={report.alreadyHere ? 'You are up to date' : 'Your history is in'}>
      <p role="status">{`${matchCount(report.added)} imported${report.period ? `, ${between(report)}` : ''}.`}</p>
      {moved.map(({ here, moveTo }) => <p key={moveTo}>{`Match ${here.match} is now match ${moveTo}.`}</p>)}
      <Link href="/matches" className={buttonVariants({ className: 'self-start' })}>See your matches</Link>
    </Scene>
  )
}

function Summary({ report, children }: { report: ImportReport, children: ReactNode }) {
  const { added, alreadyHere, beside } = report
  const news = hasNews(report)
  const adds = [between(report), beside.added.length ? `with ${formatList(beside.added).toLowerCase()}` : ''].filter(Boolean).join(', ')
  return (
    <Scene landscape={news ? 'ruins-day' : 'snow-day'} title={news ? matchCount(added, 'new ') : 'Nothing new here'}>
      <p>
        {adds && `${adds.replace(/^./, first => first.toUpperCase())}. `}
        {alreadyHere > 0 && `${matchCount(alreadyHere)} of this workbook ${alreadyHere === 1 ? 'is' : 'are'} already in the app.`}
      </p>
      {children}
    </Scene>
  )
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
    <div className="mx-auto flex w-full max-w-(--page) flex-col gap-10 px-6 pt-10 pb-14 not-has-[legend,summary]:hidden sm:px-7">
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
