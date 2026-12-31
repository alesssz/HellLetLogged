import { readFile } from 'node:fs/promises'
import { expect, test, type Page, type Request } from '@playwright/test'
import { connectTo } from '../../backend/src/repositories/session'
import { config, emptyTester, signIn as tokenOf } from '../../backend/test/local'
import { readWorkbook } from '../../backend/src/workbook/read'
import { choose, pick, signIn } from './app'
import { dropScreenshots, type Played } from './screenshot'

test.beforeAll(emptyTester)
test.afterAll(emptyTester)
test.describe.configure({ mode: 'serial' })

const group = (page: Page, name: string | RegExp) => page.getByRole('group', { name })
const review = (page: Page) => page.getByRole('button', { name: 'Review the match' }).click()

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
  await page.getByRole('link', { name: 'Add matches' }).click()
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
  await page.getByRole('link', { name: 'Add matches' }).click()
  await expect(page.getByRole('heading', { name: 'Add your matches' })).toBeVisible()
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

const WHOLE = {
  title: 'WARFARE - HILL 400', side: 'AXIS', score: '2-3', kills: 13, deaths: 5,
  rest: { scores: ['56', '120', '480', '0'], squad: ['635', '1,840', '2,460', '248'], level: '362', roles: [['SNIPER', '+500'], ['MEDIC', '+156']] },
} satisfies Played

test('the screenshots of a match can come one at a time, in any order', async ({ page }) => {
  await signIn(page, 'tester')
  await page.getByRole('link', { name: 'Add matches' }).click()
  await dropScreenshots(page, [WHOLE], 'scoreboard')
  await expect(page.getByRole('img', { name: 'Your screenshot' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByLabel('Infantry kills')).toHaveValue('')
  await dropScreenshots(page, [WHOLE], 'stats')
  await expect(page.getByLabel('Infantry kills')).toHaveValue('13', { timeout: 30_000 })
  await expect(page.getByText('0 of 1 saved')).toBeVisible()
  await expect(page.getByLabel('Squad score')).toHaveValue('5183')
  await expect(page.getByText('Or add the experience of this match')).toBeVisible()
  await dropScreenshots(page, [WHOLE], 'experience')
  await expect(page.getByLabel('Role')).toHaveText('Sniper', { timeout: 30_000 })
  await expect(page.getByText('0 of 1 saved')).toBeVisible()
})

test('the three screenshots of a match fill in one form', async ({ page }) => {
  await signIn(page, 'tester')
  await page.getByRole('link', { name: 'Add matches' }).click()
  await dropScreenshots(page, [WHOLE])
  await expect(page.getByText('0 of 1 saved')).toBeVisible({ timeout: 30_000 })
  for (const [field, value] of [['Kill score', '56'], ['Attack score', '120'], ['Defence score', '480'], ['Support score', '0'], ['Squad score', '5183'], ['Level', '362'], ['Result', '2-3']] as const) {
    await expect(page.getByLabel(field, { exact: true })).toHaveValue(value)
  }
  await expect(page.getByLabel('Role')).toHaveText('Sniper')
  await expect(page.getByLabel('Party')).toHaveText('Germany')
  await expect(page.getByRole('group', { name: 'Add what the screen does not show' })).toHaveCount(0)

  const pressed = page.getByRole('button', { pressed: true })
  await page.getByLabel('Squad score').focus()
  await expect(pressed).toHaveText('Scoreboard')
  await page.getByLabel('Level').focus()
  await expect(pressed).toHaveText('Experience')
  await page.getByRole('button', { name: 'Other image 1' }).click()
  await expect(pressed).toHaveText('Other image 1')
  await page.getByLabel('Role').click()
  await expect(page.getByRole('option').nth(1)).toHaveText('Medic')
  await page.keyboard.press('Escape')
})

test('every value is reviewed before saving, and any can be corrected', async ({ page }) => {
  await signIn(page, 'tester')
  await page.getByRole('link', { name: 'Add matches' }).click()
  // The scores do not add up to what the only role earned, so all four are doubtful.
  await dropScreenshots(page, [{ ...WHOLE, rest: { ...WHOLE.rest, roles: [['SNIPER', '+500']] } }])
  await expect(page.getByText('0 of 1 saved')).toBeVisible({ timeout: 30_000 })
  await page.getByLabel('Kill score').focus()
  await review(page)
  await expect(page.getByRole('heading', { name: 'Hill 400' })).toBeVisible()
  await expect(page.getByText('Lost 2–3')).toBeVisible()
  for (const value of ['Role Sniper', 'Infantry kills 13', 'Longest life 42:12', 'Squad score 5,183', 'Note –']) {
    await expect(page.getByRole('button', { name: value, exact: true })).toBeVisible()
  }
  await expect(page.getByText(/^Hard to read, and not checked yet: (?!.*Kill score).*Attack score, Defence score and Support score$/)).toBeVisible()

  await page.getByRole('button', { name: 'Squad score 5,183' }).hover()
  await expect(page.getByRole('button', { pressed: true })).toHaveText('Scoreboard')
  await page.getByRole('button', { name: 'Deaths 5', exact: true }).click()
  await expect(page.getByLabel('Deaths', { exact: true })).toBeFocused()
  await page.getByLabel('Deaths', { exact: true }).fill('6')
  await expect(page.getByLabel('K/D ratio')).toHaveText('2.17')
  const misread = 'K/D ratio is 2.60 on the screen, but 2.17 from these kills and deaths'
  await expect(page.getByText(misread)).toBeVisible()
  await review(page)
  await expect(page.getByRole('button', { name: 'Deaths 6', exact: true })).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: misread })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save anyway' })).toBeVisible()
  await page.getByRole('button', { name: 'Go back' }).click()
  await expect(page.getByLabel('Deaths', { exact: true })).toHaveValue('6')
})

test('without a readable screenshot the match is entered by hand, beside the image', async ({ page }) => {
  await page.route('**/ocr/**', route => route.abort())
  await signIn(page, 'tester')
  await page.getByRole('link', { name: 'Add matches' }).click()
  await dropScreenshots(page, [{ title: 'WARFARE - FOY', side: 'ALLIES', score: '2-3', kills: 13, deaths: 5 }])
  await expect(page.getByRole('alert').filter({ hasText: 'by hand' })).toBeVisible()
  await expect(page.getByLabel('Infantry kills')).toBeEditable()
  await expect(page.getByRole('img', { name: 'Your screenshot' })).toBeVisible()
})

test('a match is corrected, and deleted only after asking', async ({ page }) => {
  await signIn(page, 'tester')
  const kursk = page.getByRole('listitem').filter({ hasText: 'Kursk Day' })
  await kursk.getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Kursk Day', level: 1 })).toBeVisible()
  await expect(page.getByText('Won 5–0')).toBeVisible()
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
  await expect(page.getByText('You have no match 4')).toBeVisible()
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
  await page.getByRole('link', { name: 'Add matches' }).click()
  await page.getByRole('button', { name: 'Enter by hand' }).click()
  await matches.click()
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()

  await page.getByRole('link', { name: 'Add matches' }).click()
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
  await page.getByRole('link', { name: 'Add matches' }).click()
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
  await expect(page.getByRole('button', { name: 'Deaths 4', exact: true })).toBeVisible()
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
