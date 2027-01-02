import { readFile } from 'node:fs/promises'
import { expect, test, type Locator, type Page, type Request } from '@playwright/test'
import { connectTo } from '../../backend/src/repositories/session'
import { config, emptyTester, signIn as tokenOf } from '../../backend/test/local'
import { readWorkbook } from '../../backend/src/workbook/read'
import { match } from '../../shared/test/match'
import { choose, open, openAdd, openStats, pick, review, signIn } from './app'
import { dropScreenshots } from './screenshot'

test.beforeAll(emptyTester)
test.afterAll(emptyTester)
test.describe.configure({ mode: 'serial' })

const section = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) })
const group = (page: Page, name: string | RegExp) => page.getByRole('group', { name })

test('a match is recorded by hand, with the keyboard alone', async ({ page }) => {
  await signIn(page, 'tester')
  await page.getByRole('link', { name: 'Add matches' }).last().press('Enter')
  await page.getByRole('button', { name: 'Enter by hand' }).press('Enter')
  await expect(page.getByLabel('Map')).toBeFocused()
  const typed = [
    ['Map', 'Foy Night'], ['Type', 'Warfare'], ['Party', 'Germany'], ['Role', 'Medic'], ['Result', '32'], ['Level', '90'], ['Server', ''],
    ['Infantry kills', '12'], ['Commander kills', ''], ['Officer kills', ''], ['Headshots', '3'], ['Team kills', ''], ['Longest kill (m)', '1,242'],
    ['Longest headshot (m)', ''], ['Deaths', '4'],
  ] as const
  for (const [label, text] of typed) {
    await expect(page.getByLabel(label, { exact: true })).toBeFocused()
    await page.keyboard.type(text)
    await page.keyboard.press('Tab')
  }
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Save the match' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Match saved' })).toBeVisible()
  await page.getByRole('link', { name: 'See your matches' }).click()
  await expect(page.getByRole('listitem')).toContainText(['Foy Night'])
  await expect(page.getByRole('listitem')).toContainText(['Won 3–2'])
})

test('errors stop a match, and warnings ask', async ({ page }) => {
  await signIn(page, 'tester')
  await openAdd(page)
  await page.getByRole('button', { name: 'Enter by hand' }).click()
  await expect(page.getByLabel('Match', { exact: true })).toHaveValue('2')
  await expect(page.getByLabel('Level')).toHaveValue('90')
  await page.getByLabel('Deaths', { exact: true }).fill('-4')
  await review(page)
  await expect(page.getByLabel('Map')).toBeFocused()
  await expect(page.getByText('Needed')).toHaveCount(6)
  await expect(page.getByText('Enter a whole number, zero or more')).toBeVisible()

  for (const [label, option] of [['Map', 'Foy Day'], ['Type', 'Warfare'], ['Party', 'USA'], ['Role', 'Medic']] as const) await pick(page, label, option)
  await page.getByLabel('Result').fill('3-2')
  await page.getByLabel('Infantry kills').fill('12')
  await page.getByLabel('Deaths', { exact: true }).fill('4')
  await page.getByLabel('Headshots').fill('13')
  await review(page)
  await expect(page.getByRole('alert').filter({ hasText: 'More headshots than infantry kills. It looks like match 1' })).toBeVisible()
  await page.getByRole('button', { name: 'Headshots 13' }).click()
  await expect(page.getByLabel('Headshots')).toBeFocused()
  await page.getByLabel('Headshots').fill('3')
  await review(page)
  await expect(page.getByRole('alert').filter({ hasText: /^It looks like match 1/ })).toBeVisible()
  await page.getByRole('button', { name: 'Save anyway' }).click()
  await expect(page.getByRole('heading', { name: 'Match saved' })).toBeVisible()
})

test('a session of 5 screenshots is recorded, and no image leaves the browser', async ({ page }) => {
  test.setTimeout(120_000)
  const requests: Request[] = []
  page.context().on('request', request => request.url().startsWith('http') && requests.push(request))
  await signIn(page, 'tester')
  await openAdd(page)
  await dropScreenshots(page, [
    { title: 'WARFARE - FOY', side: 'ALLIES', score: '3-2', kills: 13, deaths: 5 },
    { title: 'OFFENSIVE - KURSK', side: 'AXIS', score: '5-0', kills: 24, deaths: 3 },
    { title: 'WARFARE - HILL 400', side: 'ALLIES', score: '1-4', kills: 31, deaths: 8 },
    { title: 'WARFARE - CARENTAN', side: 'AXIS', score: '0-5', kills: 6, deaths: 9 },
    { title: 'SKIRMISH - TOBRUK', side: 'ALLIES', score: '2-3', kills: 18, deaths: 7 },
  ])
  await expect(page.getByText('Reading…')).toHaveCount(0, { timeout: 60_000 })
  await expect(page.getByText('0 of 5 saved')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Other image 1' })).toBeVisible()

  const answers = [
    { Party: 'USA', Map: 'Foy Night' }, { Map: 'Kursk Day', Type: 'Offensive Ger' }, { Party: 'USA' },
    { Map: 'Carentan Day' }, { Party: 'Great Britain', Map: 'Tobruk Dawn' },
  ]
  for (const [index, answer] of answers.entries()) {
    await expect(page.getByLabel('Match', { exact: true })).toHaveValue(String(index + 3))
    await expect(page.getByLabel('Date')).toHaveText('5 Oct 2026')
    await pick(page, 'Role', 'Sniper')
    for (const [label, option] of Object.entries(answer)) await pick(page, label, option)
    await page.getByLabel('Kill score').fill('100')
    await review(page)
    await page.getByRole('button', { name: index < 4 ? 'Save and go to the next' : 'Save the match' }).click()
    if (index < 4) await expect(page.getByText(`${index + 1} of 5 saved`)).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: '5 matches saved' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Match 5 beat/ })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Infantry kills31Before: 24 in match 4' })).toBeVisible()
  await page.getByRole('link', { name: 'See your matches' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Sniper' })).toContainText(
    ['Lost 2–3', 'Won 5–0', 'Lost 1–4', 'Won 5–0', 'Won 3–2'].map((result, index) => new RegExp(`${['Tobruk Dawn', 'Carentan Day', 'Hill 400', 'Kursk Day', 'Foy Night'][index] ?? ''}.*${index === 1 ? 'Lost 0–5' : result}`)),
  )

  expect(new Set(requests.map(request => new URL(request.url()).host))).toEqual(new Set(['localhost:3302', '127.0.0.1:55321']))
  const sent = requests.filter(request => request.method() === 'POST')
  expect(sent.map(request => new URL(request.url()).pathname)).toEqual(['/auth/v1/token', ...Array(5).fill('/api/matches')])
  // A screenshot takes far more than the values of a match.
  for (const request of sent) expect((await request.sizes()).requestBodySize).toBeLessThan(3000)
})

test('a match is corrected, and deleted only after asking', async ({ page }) => {
  await signIn(page, 'tester')
  const kursk = page.getByRole('listitem').filter({ hasText: 'Kursk Day' })
  await kursk.getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Kursk Day', level: 1 })).toBeVisible()
  await expect(page.getByText('Won 5–0')).toBeVisible()
  await section(page, 'Combat').click()
  await page.getByRole('button', { name: 'Longest life 42:12' }).click()
  await expect(page.getByLabel('Longest life')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()

  // The ratios and the total follow from the other values.
  const figure = (name: string) => page.locator('dl').filter({ hasText: name }).getByRole('definition')
  await page.getByLabel('Shots hit').fill('100')
  await page.getByLabel('Deaths', { exact: true }).fill('4')
  await page.getByLabel('Attack score').fill('50')
  await expect(page.getByLabel('Accuracy')).toHaveText('25.00%')
  await expect(page.getByLabel('K/D ratio')).toHaveText('6.00')
  await expect(page.getByRole('textbox', { name: 'Accuracy' })).toHaveCount(0)
  await expect(figure('Accuracy')).toHaveText('25.00%')
  await expect(figure('K/D')).toHaveText('6.00')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(figure('Deaths')).toHaveText('3')

  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('button', { name: 'Date: 5 October 2026' }).press('Enter')
  await expect(page.getByRole('button', { name: '5 October 2026', exact: true })).toBeFocused()
  for (const key of ['PageUp', 'ArrowUp', 'ArrowRight']) await page.keyboard.press(key)
  await expect(page.getByRole('button', { name: '30 August 2026', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Date')).toHaveText('5 Oct 2026')
  await page.getByLabel('Date').click()
  await page.getByRole('button', { name: 'Year before' }).click()
  await page.getByRole('button', { name: 'Month after' }).click()
  await page.getByRole('button', { name: '9 November 2025', exact: true }).click()
  await expect(page.getByText('Sunday 9 November 2025')).toBeVisible()
  await expect(page.getByLabel('Date')).toBeFocused()
  await pick(page, 'Map', 'Kursk Night')
  await expect(page.getByRole('heading', { name: 'Kursk Night', level: 1 })).toBeVisible()
  await expect(page.getByText('2 values changed')).toBeVisible()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Saved')).toBeVisible()
  await page.getByRole('link', { name: 'Match before' }).click()
  await expect(page.getByText('Match 3,')).toBeVisible()
  await page.getByRole('link', { name: 'Match after' }).click()
  await expect(page.getByText('Match 4,')).toBeVisible()
  await page.getByRole('link', { name: 'Your matches' }).click()
  const corrected = page.getByRole('listitem').filter({ hasText: 'Kursk Night' })
  await corrected.getByRole('link').click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Keep it' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete the match' }).click()
  await expect(page.getByRole('listitem').first()).toBeVisible()
  await expect(corrected).toHaveCount(0)
  await page.goto('/matches/4')
  await expect(page.getByText('There is no match 4')).toBeVisible()
})

test('matches are exported, then only the new ones', async ({ page }) => {
  await signIn(page, 'tester')
  await choose(page, 'Export')
  const lists = await connectTo(config)(await tokenOf('tester')).lists.read()
  const exporting = async (button: string) => {
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: button }).click()])
    return (await readWorkbook(await readFile(await download.path()), lists)).matches.map(({ match }) => match)
  }
  const [text, field] = await Promise.all([page.getByText('Open the file, copy its rows'), page.getByLabel('From match')].map(item => item.boundingBox()))
  expect(field?.width).toBe(text?.width)
  await page.getByLabel('From match').fill('5')
  expect(await exporting('Export 3 matches')).toEqual([5, 6, 7])
  expect(await exporting('Export all 6')).toEqual([1, 2, 3, 5, 6, 7])
  await page.reload()
  await expect(page.getByLabel('From match')).toHaveValue('8')
  await expect(page.getByText('No match from this one on.')).toBeVisible()
})

test('leaving asks before losing what is not saved', async ({ page }) => {
  const question = page.getByRole('alertdialog', { name: 'Leave without saving?' })
  const matches = page.getByRole('navigation').getByRole('link', { name: 'Matches' })
  await signIn(page, 'tester')
  await openAdd(page)
  await page.getByRole('button', { name: 'Enter by hand' }).click()
  await matches.click()
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()

  await openAdd(page)
  await page.getByRole('button', { name: 'Enter by hand' }).click()
  await page.getByLabel('Infantry kills').fill('12')
  await matches.click()
  await expect(question).toContainText('1 match is not saved yet.')
  await expect(question.getByRole('button', { name: 'Stay' })).toBeFocused()
  await question.getByRole('button', { name: 'Stay' }).click()
  await expect(page.getByLabel('Infantry kills')).toHaveValue('12')
  const [warning] = await Promise.all([page.waitForEvent('dialog'), page.evaluate(() => setTimeout(() => location.reload()))])
  expect(warning.type()).toBe('beforeunload')
  await warning.dismiss()
  await page.getByRole('link', { name: '← Your matches' }).click()
  await question.getByRole('button', { name: 'Leave' }).click()
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()

  await page.goto('/matches/1')
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Deaths', { exact: true }).fill('9')
  await matches.click()
  await expect(question).toContainText('The changes to match 1 are not saved yet.')
  await question.getByRole('button', { name: 'Stay' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await matches.click()
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()
})

test('recording, editing and exporting fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  await signIn(page, 'tester')
  await openAdd(page)
  await dropScreenshots(page, [{ title: 'WARFARE - FOY', side: 'ALLIES', score: '2-3', kills: 13, deaths: 5 }, { title: 'WARFARE - KURSK', side: 'ALLIES', score: '2-3', kills: 14, deaths: 5 }])
  await expect(group(page, 'Suggested')).toBeVisible({ timeout: 30_000 })
  expect(await overflow()).toBe(0)
  for (const [label, option] of [['Role', 'Medic'], ['Party', 'USA'], ['Map', 'Foy Day']] as const) await pick(page, label, option)
  await review(page)
  await expect(page.getByRole('button', { name: 'Deaths 5', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Deaths 5', exact: true }).scrollIntoViewIfNeeded()
  const [lowest, menu] = await Promise.all([page.getByRole('button', { name: 'Go back' }), page.getByRole('navigation')].map(item => item.boundingBox()))
  expect((lowest?.y ?? 0) + (lowest?.height ?? 0)).toBeLessThanOrEqual(menu?.y ?? 0)
  expect(await overflow()).toBe(0)
  await page.goto('/matches/1')
  await section(page, 'Combat').click()
  await expect(page.getByRole('button', { name: /^Deaths 4 / })).toBeVisible()
  expect(await overflow()).toBe(0)
  await page.getByRole('button', { name: 'Edit' }).click()
  await expect(group(page, 'Combat')).toBeVisible()
  expect(await overflow()).toBe(0)
  await page.getByLabel('Date').click()
  await expect(page.getByRole('dialog', { name: 'Date' })).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await choose(page, 'Export')
  await expect(page.getByLabel('From match')).toBeVisible()
  expect(await overflow()).toBe(0)
})

test('a match is compared with those like it, as many as the player wants in common', async ({ page }) => {
  const headers = { Authorization: `Bearer ${await tokenOf('tester')}` }
  const played = { map: 'Stalingrad Day', party: 'URSS', revives: 1 }
  const others = Array.from({ length: 10 }, (_, index) => match({ ...played, match: 101 + index, infantryKills: index + 1, ...index === 9 && { party: 'Germany' } }))
  for (const data of [...others, match({ ...played, match: 111, infantryKills: 60 })]) {
    expect((await page.request.post('/api/matches?confirmed=true', { headers, data })).status()).toBe(201)
  }
  await signIn(page, 'tester')
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()
  await page.goto('/matches/111')
  await expect(page.getByRole('heading', { name: /^Match 111 beat \d+ records$/ })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^Infantry kills60Before: / })).toBeVisible()
  const better = page.getByRole('region', { name: 'Better than usual' })
  await expect(page.getByText('Averages of your 10 other matches with the same map, type and role.')).toBeVisible()
  await expect(better).toContainText('Infantry kills')
  await expect(better).toContainText('Higher than in 10 of 10, average 5.5')
  await expect(page.getByRole('region', { name: 'Worse than usual' })).toContainText('Nothing far from your average')

  await page.getByRole('button', { name: 'Compare by' }).press('Enter')
  await expect(page.getByText('Only 9 matches are the same in everything, so party can differ.')).toBeVisible()
  await page.getByRole('menuitemcheckbox', { name: 'party URSS' }).press('Enter')
  await expect(page.getByRole('menuitemcheckbox', { checked: true })).toHaveCount(4)
  await page.keyboard.press('Escape')
  await expect(page.getByText('Averages of your 9 other matches with the same map, type, role and party.')).toBeVisible()
  await expect(better).toContainText('Higher than in 9 of 9, average 5.0')

  await expect(section(page, 'Combat')).toContainText('Infantry kills 60')
  await expect(section(page, 'Support')).toContainText('As usual')
  await expect(section(page, 'Weapons')).not.toContainText('As usual')
  await section(page, 'Combat').click()
  await expect(page.getByRole('button', { name: 'Infantry kills higher than usual 60 average 5.0' })).toBeVisible()
})

test('the distances of the kills are spread, and the longest found by role, party and map', async ({ page }) => {
  const headers = { Authorization: `Bearer ${await tokenOf('tester')}` }
  const shots = [
    { match: 201, map: 'Tobruk Day', role: 'Sniper', longestKill: 2420, longestHeadshot: 340 },
    { match: 202, map: 'Tobruk Dusk', role: 'Spotter', longestKill: 2310, longestHeadshot: 2310 },
  ]
  for (const data of shots) expect((await page.request.post('/api/matches?confirmed=true', { headers, data: match(data) })).status()).toBe(201)
  await signIn(page, 'tester')
  await openStats(page, 'Records')
  await page.getByRole('button', { name: /^Kill distance/ }).click()
  await expect(page.getByRole('table', { name: 'Longest kill' }).getByRole('row', { name: /^2401–2500 m 1 / })).toBeVisible()
  await expect(page.getByRole('row', { name: /^Sniper \d 2,420 m 201 / })).toBeVisible()
  await page.getByRole('button', { name: 'Map', exact: true }).click()
  await expect(page.getByRole('row', { name: /^Tobruk \d 2,420 m 201 2,310 m 202$/ })).toBeVisible()
  await page.getByRole('button', { name: 'Each time of day' }).click()
  await page.getByRole('row', { name: /^Tobruk Dusk/ }).getByRole('link').first().click()
  await expect(page.getByText('Match 202,')).toBeVisible()
  await page.setViewportSize({ width: 360, height: 740 })
  await page.getByRole('link', { name: '← Records' }).click()
  await expect(page.getByRole('row', { name: /^Tobruk Dusk/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
})

test('a match can be read even when the others cannot', async ({ page }) => {
  await page.route('**/api/matches/all', route => route.abort())
  await signIn(page, 'tester')
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()
  await page.goto('/matches/111')
  await expect(page.getByText('No comparison with your other matches.')).toBeVisible()
  await section(page, 'Combat').click()
  await expect(page.getByRole('button', { name: /^Infantry kills 60/ })).toBeVisible()
})

test('another member browses the shared matches without changing them, until they are shared no more', async ({ page }) => {
  const headers = { Authorization: `Bearer ${await tokenOf('tester')}` }
  const change = async (data: object) => expect((await page.request.patch('/api/me', { headers, data })).status()).toBe(200)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  // A card hides what does not fit in it.
  const hidden = (table: Locator) => table.evaluate(({ scrollWidth, parentElement }) => scrollWidth - (parentElement?.clientWidth ?? 0))
  const edit = page.getByRole('button', { name: /^Edit|^Add/ })
  for (const [method, path, data] of [
    ['put', 'progress', { startedOn: '2020-04-19', hoursPlayed: 1180.5, hoursOn: '2026-10-06', roleLevels: [] }],
    ['put', 'matches/111?confirmed=true', match({ match: 111, map: 'Stalingrad Day', infantryKills: 60, note: 'for my eyes only', nemesis: '[ABC] Otter', nemesisKills: 3 })],
    ['post', 'clans', { tag: 'ABC' }],
  ] as const) expect((await page.request[method](`/api/${path}`, { headers, data })).ok()).toBe(true)
  await change({ name: 'Ines', sharesMatches: true })
  try {
    await signIn(page, 'player')
    await open(page, 'Players')
    await page.getByRole('link', { name: /^Ines Last match on / }).click()
    await expect(page.getByRole('heading', { name: 'Ines\'s matches' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Players' })).toHaveAttribute('aria-current', 'page')
    await page.getByRole('searchbox', { name: 'Search' }).fill('stalingrad')
    await page.getByRole('link', { name: /^Stalingrad Day/ }).first().click()
    await expect(page.getByText('Match 111,')).toBeVisible()
    await expect(page.getByText(/^Averages of Ines's \d+ other matches/)).toBeVisible()
    await section(page, 'Combat').click()
    await expect(page.getByText('Infantry kills', { exact: true }).last()).toBeVisible()
    await expect(edit).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Infantry kills|^Note/ })).toHaveCount(0)
    await expect(page.getByText('for my eyes only')).toHaveCount(0)
    await page.getByRole('link', { name: '← Ines\'s matches' }).click()
    await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('stalingrad')

    await page.getByRole('navigation', { name: 'Ines' }).getByRole('link', { name: 'Stats' }).click()
    await expect(page.getByRole('region', { name: 'Hours and levels' })).toContainText('1,180.5')
    const stats = page.getByRole('navigation', { name: 'Stats' })
    for (const name of ['Trends', 'Breakdown', 'Records', 'Opponents']) {
      await stats.getByRole('link', { name }).click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
      await expect(edit).toHaveCount(0)
    }
    await expect(page.getByRole('columnheader', { name: 'Killed Ines' })).toBeVisible()
    await page.getByRole('link', { name: 'Clans' }).click()
    await expect(page.getByText('1 met of the 1 clan Ines follows')).toBeVisible()
    await expect(edit).toHaveCount(0)
    await stats.getByRole('link', { name: 'Records' }).click()
    await page.getByRole('link', { name: /Match 111/ }).first().click()
    await expect(page.getByRole('heading', { name: 'Stalingrad Day' })).toBeVisible()
    // Each page asks again for the player: an answer still on its way would already be "Not shared".
    await Promise.all([page.waitForResponse(/\/api\/players\/[^/]+$/), page.getByRole('link', { name: '← Records' }).click()])
    await expect(page.getByRole('navigation', { name: 'Ines' })).toBeVisible()

    await change({ sharesMatches: false })
    await stats.getByRole('link', { name: 'Overview' }).click()
    await expect(page.getByRole('heading', { name: 'Not shared' })).toBeVisible()
    await expect(page.getByText('Ines')).toHaveCount(0)
    await page.getByRole('link', { name: 'See the players' }).click()
    await expect(page.getByRole('heading', { name: 'Players' })).toBeVisible()
    await expect(page.getByText('Ines')).toHaveCount(0)

    await change({ name: 'A'.repeat(60), sharesMatches: true })
    await page.reload()
    await page.setViewportSize({ width: 360, height: 740 })
    await page.getByRole('link', { name: /^A{60}/ }).click()
    await expect(page.getByRole('heading', { name: /^A{19}…'s matches/ })).toBeVisible()
    expect(await overflow()).toBe(0)
    for (const path of ['/overview', '/breakdown/map-and-role', '/opponents/players', '/opponents/clans', '/matches/111']) {
      await page.goto(page.url().replace(/(players\/[^/]+)\/.*/, `$1${path}`))
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (path.startsWith('/opponents')) await expect(page.getByRole('table')).toBeVisible()
      expect(await overflow(), path).toBe(0)
      for (const table of await page.getByRole('table').all()) expect(await hidden(table), path).toBeLessThanOrEqual(0)
    }

    await page.goto(page.url().replace('/matches/111', '/opponents/clans'))
    const clan = page.getByRole('row', { name: /^ABC/ })
    for (const width of [360, 700, 1024, 1440]) {
      await page.setViewportSize({ width, height: 740 })
      expect((await clan.getByText('1 player').boundingBox())?.height, `one line at ${width}`).toBeLessThan(30)
      expect((await clan.locator('img').boundingBox())?.width, `chevron at ${width}`).toBe(width < 640 ? 16 : 20)
      expect(await hidden(page.getByRole('table')), `table at ${width}`).toBeLessThanOrEqual(0)
    }
  } finally {
    await change({ name: 'New player', sharesMatches: false })
  }
})
