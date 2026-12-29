import { placeOf } from '@hell-let-logged/shared'
import { Landscape } from './landscape'

export interface QueuedMatch {
  id: string
  map: string
  state: string
  saved: boolean
}

/** The matches of a session, in the order they were played. */
export function MatchQueue({ matches, current, onChoose }: { matches: QueuedMatch[], current: string, onChoose: (id: string) => void }) {
  return (
    <ol className="-mx-1 flex gap-3 overflow-x-auto p-1">
      {matches.map(({ id, map, state, saved }, index) => (
        <li key={id}>
          <button
            type="button"
            disabled={saved}
            aria-current={id === current}
            className="group w-30 cursor-pointer text-left text-base/snug disabled:cursor-default disabled:opacity-50"
            onClick={() => onChoose(id)}
          >
            <Landscape map={map} className="mb-1.5 h-20 w-full rounded-xl outline-primary group-aria-[current=true]:outline-3" />
            <span className="block truncate font-semibold">{map ? placeOf(map) : `Match ${index + 1}`}</span>
            <span className="block text-muted-foreground">{state}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
