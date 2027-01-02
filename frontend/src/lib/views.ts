import { useState } from 'react'
import type { FigureName } from './analysis'
import { NO_FILTERS, type Sort } from './matches'
import type { Order } from './opponents'
import { usePlayer } from './player'
import type { DistanceGrouping } from './records'
import type { ChartName } from './trends'

/** How many matches the list shows at first, and adds each time. */
export const PAGE = 50

const FIRST = {
  matches: { search: '', filters: NO_FILTERS, sort: 'Newest first' as Sort, shown: PAGE },
  trends: { chart: 'K/D' as ChartName, byMatch: false, every: false },
  records: { section: 'Combat', by: 'Role' as DistanceGrouping },
  opponents: { order: 'Killed you most' as Order, search: '', shown: PAGE, player: '', clan: '' },
  /** What is chosen in one analysis holds in the others. */
  analyses: { filters: NO_FILTERS, figure: 'Matches' as FigureName, lowestFirst: false, byTime: false },
}

type Views = typeof FIRST

/** The pages as they were left, to find them again after opening another. Those of each player apart. */
const kept: Record<string, Views> = {}

export function useView<Name extends keyof Views>(name: Name): [Views[Name], (changes: Partial<Views[Name]>) => void] {
  const player = usePlayer().at('')
  const left = () => kept[player] ?? FIRST
  const [view, setView] = useState(() => left()[name])
  return [view, (changes) => {
    const changed = { ...left()[name], ...changes }
    kept[player] = { ...left(), [name]: changed }
    setView(changed)
  }]
}
