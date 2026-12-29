import { fieldsFrom, type ScreenFieldId } from '@hell-let-logged/shared'
import type { Field, ReadValues } from './draft'

/** Fields shown together in a form. */
export interface Group {
  title: string
  about?: string
  fields: Field[]
  /** Below the button that saves, and opened on demand. */
  closed?: boolean
}

const SCREEN = fieldsFrom('screen').map(({ id }) => id)
const SCORES: Field[] = ['killScore', 'attackScore', 'defenceScore', 'supportScore', 'squadScore']

const between = (first: ScreenFieldId, last: ScreenFieldId) => SCREEN.slice(SCREEN.indexOf(first), SCREEN.indexOf(last) + 1)

/** Every field, in the sections of the game's screen. */
export const EVERY_FIELD: Group[] = [
  { title: 'The match', fields: ['match', 'date', 'map', 'type', 'party', 'role', 'result', 'level', 'server', 'matchTime'] },
  { title: 'Combat', fields: between('infantryKills', 'roadkills') },
  { title: 'Weapons', fields: between('artilleryKills', 'grenadesThrown') },
  { title: 'Support', fields: between('sectorCaptures', 'abilitiesUsed') },
  { title: 'Deployment', fields: between('timesGivenUp', 'deploysAtHalfTrack') },
  { title: 'Scores', fields: [...SCORES, 'totalScore'] },
  { title: 'Note', fields: ['note'] },
]

/** After the screenshots: first what needs the player, last what does not. */
export function groupsAfter({ toCheck, values }: ReadValues): Group[] {
  const missing = (['role', 'party', 'map', 'type', ...SCORES] as const).filter(field => !toCheck.includes(field) && !values[field])
  const screens = [...missing.includes('killScore') ? ['the scoreboard'] : [], ...missing.includes('role') ? ['the experience'] : []]
  const settled = (['match', 'date', 'level', 'role', 'result', 'map', 'type', 'party', 'server', ...SCORES] as const)
    .filter(field => !toCheck.includes(field) && !missing.some(other => other === field))
  const clear: Field[] = ([...SCREEN, 'totalScore', 'matchTime'] as const).filter(field => !toCheck.includes(field))
  const groups: Group[] = [
    {
      title: toCheck.length === 1 ? 'Check this value' : `Check these ${toCheck.length} values`,
      about: 'Hard to read. Compare them with the screenshot.',
      fields: toCheck,
    },
    {
      title: 'Add what the screen does not show',
      about: screens.length ? `Or add ${screens.join(' and ')} of this match: ${screens.length > 1 ? 'they fill' : 'it fills'} in most of it.` : undefined,
      fields: missing,
    },
    { title: 'Suggested', fields: settled },
    { title: `See the ${clear.length} values read clearly`, fields: clear, closed: true },
    { title: 'Add a note', fields: ['note'], closed: true },
  ]
  return groups.filter(({ fields }) => fields.length)
}
