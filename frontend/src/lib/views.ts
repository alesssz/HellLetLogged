import { useState } from 'react'
import type { FigureName } from './analysis'
import { NO_FILTERS, type Sort } from './matches'
import type { Order } from './opponents'
import type { DistanceGrouping } from './records'
import type { ChartName } from './trends'

/** How many matches the list shows at first, and adds each time. */
export const PAGE = 50

/** The pages as the player left them, to find them again after opening another. */
const views = {
  matches: { search: '', filters: NO_FILTERS, sort: 'Newest first' as Sort, shown: PAGE },
  trends: { chart: 'K/D' as ChartName, byMatch: false, every: false },
  records: { section: 'Combat', by: 'Role' as DistanceGrouping },
  opponents: { order: 'Killed you most' as Order, search: '', shown: PAGE, player: '', clan: '' },
  /** What is chosen in one analysis holds in the others. */
  analyses: { filters: NO_FILTERS, figure: 'Matches' as FigureName, lowestFirst: false, byTime: false },
}

type Views = typeof views

export function changeView<Name extends keyof Views>(name: Name, changes: Partial<Views[Name]>): Views[Name] {
  views[name] = { ...views[name], ...changes }
  return views[name]
}

export function useView<Name extends keyof Views>(name: Name): [Views[Name], (changes: Partial<Views[Name]>) => void] {
  const [view, setView] = useState(views[name])
  return [view, changes => setView(changeView(name, changes))]
}
