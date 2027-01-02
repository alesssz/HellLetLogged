import type { Player } from '@hell-let-logged/shared'
import { createContext, useContext } from 'react'

interface Shown {
  /** Null when they are the user's own. */
  name: string | null
  /** An address of the app, or of the API, for the same thing of the player shown. */
  at: (path: string) => string
  /** A text that speaks to the user, with the player's name in place of "you". */
  worded: (text: string) => string
}

/** A name can be 60 letters without a space: whole, it would push a sentence off the screen of a phone. */
const LONGEST = 20
const shorten = (name: string) => name.length > LONGEST ? `${[...name].slice(0, LONGEST - 1).join('').trimEnd()}…` : name

export const shownOf = (player: Player | null): Shown => ({
  name: player?.name ?? null,
  at: path => player ? `/players/${player.id}${path}` : path,
  worded: text => player ? text.replace(/\byou(r?)\b/gi, (_you, owns: string) => shorten(player.name) + (owns && '\'s')) : text,
})

export const ShownPlayer = createContext(shownOf(null))

/** Whose matches are on screen: another player's can only be looked at. */
export const usePlayer = () => useContext(ShownPlayer)
