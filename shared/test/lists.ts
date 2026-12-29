import type { Lists } from '../src'

const entries = <Kind extends string>(kinds: Record<string, Kind>) => Object.entries(kinds).map(([name, kind]) => ({ name, kind, hidden: false }))

/** A part of the real lists. */
export const LISTS: Lists = {
  map: [
    ...entries({
      'Foy Day': 'snow', 'Foy Night': 'snow', 'Hill 400': 'forest', 'Kursk Day': 'steppe', 'Kursk Night': 'steppe',
      'Sainte-Mère-Église Day': 'bocage', 'Sainte-Mère-Église Night': 'bocage', 'Utah Beach Day': 'beach', 'Utah Beach Night': 'beach',
    }),
    { name: 'Kursk Dusk', kind: 'steppe', hidden: true },
  ],
  type: entries({ 'Offensive Ger': 'Offensive', 'Offensive US': 'Offensive', 'Skirmish': 'Skirmish', 'Warfare': 'Warfare' }),
  party: entries({ Germany: 'Axis', URSS: 'Allies', USA: 'Allies' }),
  role: entries({ 'Anti-Tank': 'Infantry', 'Crewman': 'Armor', 'Medic': 'Infantry', 'Officer': 'Infantry', 'Sniper': 'Recon' }),
}
