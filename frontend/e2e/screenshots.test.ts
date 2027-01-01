import { expect, test } from '@playwright/test'
import { openAdd, review, signIn } from './app'
import { dropScreenshots, type Played } from './screenshot'

// Reading is what takes time, and nothing is saved here.
test.describe.configure({ mode: 'parallel' })

const WHOLE = {
  title: 'WARFARE - HILL 400', side: 'AXIS', score: '2-3', kills: 13, deaths: 5,
  rest: { scores: ['56', '120', '480', '0'], squad: ['635', '1,840', '2,460', '248'], level: '362', roles: [['SNIPER', '+500'], ['MEDIC', '+156']] },
} satisfies Played

test('the screenshots of a match can come one at a time, in any order', async ({ page }) => {
  await signIn(page, 'player')
  await openAdd(page)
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
  await signIn(page, 'player')
  await openAdd(page)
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
  await signIn(page, 'player')
  await openAdd(page)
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
  await signIn(page, 'player')
  await openAdd(page)
  await dropScreenshots(page, [{ title: 'WARFARE - FOY', side: 'ALLIES', score: '2-3', kills: 13, deaths: 5 }])
  await expect(page.getByRole('alert').filter({ hasText: 'by hand' })).toBeVisible()
  await expect(page.getByLabel('Infantry kills')).toBeEditable()
  await expect(page.getByRole('img', { name: 'Your screenshot' })).toBeVisible()
})
