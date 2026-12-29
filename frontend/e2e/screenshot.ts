import type { Page } from '@playwright/test'
import { writeInput } from '../src/lib/format'
import { CELLS, EXPERIENCE_TITLE_AREA, LEVEL_AREA, ROLES_AREA, ROLE_VALUES, ROW_STRIP, SCORE_AREA, SCORE_COLUMNS, SIDE_AREA, TITLE_AREA, type Area } from '../src/reader/layout'

export interface Played {
  /** The player's, on the left of the screen. */
  side: 'ALLIES' | 'AXIS'
  score: string
  title: string
  kills: number
  deaths: number
  /** With it come the scoreboard and the experience too. */
  rest?: { scores: string[], squad: string[], level: string, roles: [name: string, earned: string][] }
}

/** The values of an invented match, as the game writes them, so that they agree with each other. */
function textsOf({ kills, deaths }: Played): string[] {
  const values: Partial<Record<typeof CELLS[number]['id'], string>> = {
    infantryKills: String(kills), deaths: String(deaths), kdRatio: (kills / deaths).toFixed(2), shotsFired: '400', shotsHit: '50', accuracy: '12.50%',
    longestKill: '242M', longestHeadshot: '120M', nemesis: 'Pellworm (3)', victim: 'Tallowby (4)',
    shortestLife: '1:50', averageLife: '11:26', longestLife: writeInput('longestLife', 2532), munitionsSpent: '3,545',
  }
  return CELLS.map(({ id }) => values[id] ?? '0')
}

const middleOf = ({ top, bottom }: Area) => (top + bottom) / 2

/** Drops invented screenshots on the page, played one hour apart, and an image of something else; or `only` some of them. */
export async function dropScreenshots(page: Page, matches: Played[], only = '') {
  const screens = matches.map(match => ({
    ...match, texts: CELLS.map(({ right, middle }, index) => ({ text: textsOf(match)[index] ?? '', right, middle })),
  }))
  const dataTransfer = await page.evaluateHandle(async ({ screens, only, scoreMiddle, side, titleRight, columns, rowsTop, experience }) => {
    const transfer = new DataTransfer()
    const canvas = new OffscreenCanvas(3840, 2160)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No canvas')
    const clear = () => {
      context.fillStyle = '#121416'
      context.fillRect(0, 0, 3840, 2160)
    }
    const write = (text: string, right: number, middle: number, height: number, colour: string) => {
      context.font = `600 ${Math.round(height * 2160 / 0.72)}px "Arial Narrow", Arial, sans-serif`
      context.fillStyle = colour
      context.textAlign = 'right'
      context.fillText(text, right * 3840, (middle + height / 2) * 2160)
    }
    const save = async (name: string, hour: number) => {
      if (!name.includes(only)) return
      const lastModified = new Date(2026, 9, 5, hour).getTime()
      transfer.items.add(new File([await canvas.convertToBlob()], name, { type: 'image/png', lastModified }))
    }
    // The latest first: the page puts them in the order they were played.
    for (const [index, { texts, side: name, score, title, rest }] of [...screens.entries()].reverse()) {
      const writeTitle = () => {
        write('Iron Orchard 1', titleRight, 0.018, 0.009, '#ffffff')
        write(title, titleRight, 0.036, 0.009, '#ffffff')
      }
      const writeScore = () => {
        write(score, 0.53, scoreMiddle, 0.05, '#dfd07b')
        write(name, side.right, side.middle, 0.036, '#e0e0e0')
      }
      if (rest) {
        clear()
        writeTitle()
        write('TOTAL XP', experience.title.right, experience.title.middle, 0.0165, '#ffffff')
        write(rest.level, experience.level.right, experience.level.middle, 0.035, '#dfd07b')
        for (const [line, [role, earned]] of rest.roles.entries()) {
          write(role, experience.roles.right, experience.roles.top + line * 0.05, 0.0125, '#ffffff')
          write(earned, experience.earned, experience.roles.top + line * 0.05, 0.0125, '#dfd07b')
        }
        await save(`${index} experience.png`, 15 + index)
        clear()
        writeTitle()
        writeScore()
        for (const [line, band] of ['row', 'row', 'squad', 'row', 'own', 'row', 'row', 'row'].entries()) {
          const top = rowsTop + line * 0.033
          context.fillStyle = { row: '#2f2f2f', squad: '#161616', own: '#4d4d4d' }[band] ?? ''
          context.fillRect(100, top * 2160, 1750, 0.032 * 2160)
          for (const [column, right] of columns.entries()) {
            const text = (band === 'own' ? rest.scores : band === 'squad' ? rest.squad : [])[column] ?? ''
            write(text, right - 0.006, top + 0.016, 0.0118, '#ffffff')
          }
        }
        await save(`${index} scoreboard.png`, 15 + index)
      }
      clear()
      for (const { text, right, middle } of texts) write(text, right, middle, 0.012, '#dfd07b')
      writeScore()
      writeTitle()
      await save(`${index} stats.png`, 15 + index)
    }
    clear()
    write('Something else', 0.6, 0.5, 0.05, '#ffffff')
    await save('other.png', 15)
    return transfer
  }, {
    screens,
    only,
    scoreMiddle: middleOf(SCORE_AREA),
    side: { right: SIDE_AREA.right - 0.004, middle: middleOf(SIDE_AREA) },
    titleRight: TITLE_AREA.right - 0.002,
    columns: SCORE_COLUMNS.map(({ right }) => right),
    rowsTop: ROW_STRIP.top + 0.02,
    experience: {
      title: { right: EXPERIENCE_TITLE_AREA.right - 0.002, middle: middleOf(EXPERIENCE_TITLE_AREA) },
      level: { right: LEVEL_AREA.right - 0.002, middle: middleOf(LEVEL_AREA) },
      roles: { right: ROLES_AREA.right - 0.01, top: ROLES_AREA.top + 0.04 },
      earned: ROLE_VALUES.right - 0.003,
    },
  })
  await page.getByRole('heading', { level: 1 }).dispatchEvent('drop', { dataTransfer })
}
