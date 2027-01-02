import type { ReactNode } from 'react'
import { formatCount, formatNumber } from '@/lib/format'
import { ORDER_NAMES, type Opponent, type Order } from '@/lib/opponents'
import { usePlayer } from '@/lib/player'
import { cn } from '@/lib/utils'
import { Controls, OrderBy } from './analysis'
import { TABLE } from './period-table'
import { TONES } from './match-comparison'

const ON_PC = 'max-sm:hidden'

/** How many there are, and the order that players and clans share. */
export function OpponentControls({ about, order, onOrder }: { about: string, order: Order, onOrder: (order: Order) => void }) {
  const { worded } = usePlayer()
  return (
    <Controls about={about}>
      <OrderBy id="order" options={ORDER_NAMES.map(worded)} value={worded(order)} onChoose={name => onOrder(ORDER_NAMES.find(order => worded(order) === name) ?? order)} />
    </Controls>
  )
}

/** Players, or clans, with the kills of each side. A row opens on what is behind it. */
export function OpponentsTable<Shown extends Opponent>({ of, opponents, about, last, open, onOpen, children }: {
  of: string
  opponents: Shown[]
  /** Below the name. */
  about?: (opponent: Shown) => string
  /** What the last column shows. */
  last: [heading: string, of: (opponent: Shown) => string]
  open: string
  onOpen: (name: string) => void
  children: (opponent: Shown) => ReactNode
}) {
  const { name: player, worded } = usePlayer()
  // Longer than "you": it would push the last columns out.
  const side = cn(player && 'min-w-16 wrap-anywhere sm:min-w-28')
  const most = Math.max(1, ...opponents.flatMap(({ killedYou, killed }) => [killedYou, killed]))
  return (
    <table className={cn(TABLE, 'max-sm:whitespace-normal max-sm:[&_td]:px-1 max-sm:[&_th]:px-1')}>
      <thead className="text-base whitespace-normal text-muted-foreground *:*:font-medium">
        <tr>
          <th scope="col">{of}</th>
          <th scope="col" className={side}>{worded('Killed you')}</th>
          <td className={cn(ON_PC, 'w-2/5')} />
          <th scope="col" className={side}>{worded('You killed')}</th>
          <th scope="col" className={ON_PC}>{last[0]}</th>
          <td />
        </tr>
      </thead>
      {opponents.map((opponent) => {
        const { name, nemesis, victim, killedYou, killed } = opponent
        const opened = name === open
        return (
          <tbody key={name}>
            <tr className="relative border-t border-border hover:bg-raised">
              <th scope="row" className="font-normal wrap-anywhere whitespace-normal sm:min-w-40">
                <button type="button" aria-expanded={opened} className="cursor-pointer text-left font-display text-[21px]/[1.1] font-bold after:absolute after:inset-0" onClick={() => onOpen(opened ? '' : name)}>{name}</button>
                {about && <span className="block text-base/snug whitespace-nowrap text-muted-foreground">{about(opponent)}</span>}
              </th>
              <Kills kills={killedYou} matches={nemesis.length} className={TONES.worse} />
              <td className={ON_PC}>
                <div className="grid grid-cols-2 gap-0.5">
                  <div className="h-2.5 justify-self-end rounded-l bg-lost" style={{ width: `${100 * killedYou / most}%` }} />
                  <div className="h-2.5 rounded-r bg-won" style={{ width: `${100 * killed / most}%` }} />
                </div>
              </td>
              <Kills kills={killed} matches={victim.length} className={TONES.better} />
              <td className={ON_PC}>{last[1](opponent)}</td>
              <td><img src="/chevron.svg" alt="" className={cn('ml-auto size-5 max-w-none max-sm:size-4', opened && 'rotate-180')} /></td>
            </tr>
            {opened && <tr className="bg-background/35"><td colSpan={6} className="text-left whitespace-normal">{children(opponent)}</td></tr>}
          </tbody>
        )
      })}
    </table>
  )
}

function Kills({ kills, matches, className }: { kills: number, matches: number, className: string }) {
  return (
    <td>
      {matches
        ? (
            <>
              <span className={cn('block font-semibold', className)}>{formatNumber(kills)}</span>
              {' '}
              <span className="block text-sm text-muted-foreground">{`in ${formatCount(matches, 'match', 'matches')}`}</span>
            </>
          )
        : <span className="text-muted-foreground">–</span>}
    </td>
  )
}
