'use client'

import type { Match } from '@hell-let-logged/shared'
import { Analysis, Controls } from '@/components/analysis'
import { DistanceSection } from '@/components/kill-distance'
import { MainRecord, RecordsSection } from '@/components/records'
import { Sections } from '@/components/sections'
import { formatCount, formatDate } from '@/lib/format'
import { ENOUGH_SHOTS, RECORDS, recordsOf, TO_BEAT } from '@/lib/records'
import { useView } from '@/lib/views'

export default function RecordsPage() {
  return <Analysis title="Records">{matches => <Records matches={matches} />}</Analysis>
}

function Records({ matches }: { matches: Match[] }) {
  const [{ section }, change] = useView('records')
  const { Main, ...others } = RECORDS
  const latest = recordsOf(matches, TO_BEAT).flatMap(({ best }) => best ? [best.match] : []).toSorted((a, b) => b.match - a.match)[0]
  return (
    <>
      <Controls about={`${formatCount(matches.length, 'match', 'matches')}${latest ? `. The latest record is from ${formatDate(latest.date, { month: 'short' })}` : ''}`} />
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
        {recordsOf(matches, Main).map(found => <MainRecord key={found.id} {...found} />)}
      </div>
      <Sections title="Every other record" about={`Accuracy and efficiency need at least ${ENOUGH_SHOTS} shots`} open={section} onOpen={section => change({ section })}>
        <RecordsSection title="Combat" found={recordsOf(matches, others.Combat)} />
        <DistanceSection matches={matches} />
        <RecordsSection title="Weapons" found={recordsOf(matches, others.Weapons)} />
        <RecordsSection title="Support" found={recordsOf(matches, others.Support)} />
        <RecordsSection title="Worst" found={recordsOf(matches, others.Worst)} />
      </Sections>
    </>
  )
}
