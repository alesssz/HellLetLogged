import { expect, test } from '@playwright/test'
import { removeAtlantis } from '../../backend/test/local'
import { pick, signIn } from './app'
import { dropScreenshots } from './screenshot'

test.beforeAll(removeAtlantis)
test.afterAll(removeAtlantis)
test.describe.configure({ mode: 'serial' })

test('a map that a screenshot shows for the first time is added without losing the match', async ({ page }) => {
  await signIn(page, 'admin')
  await page.getByRole('link', { name: 'Add matches' }).click()
  await dropScreenshots(page, [{ title: 'WARFARE - ATLANTIS', side: 'ALLIES', score: '2-3', kills: 13, deaths: 5 }])
  await expect(page.getByText('The screenshot says “ATLANTIS”, which is not in the list.')).toBeVisible({ timeout: 30_000 })
  await pick(page, 'Role', 'Medic')

  const [lists] = await Promise.all([page.waitForEvent('popup'), page.getByRole('link', { name: 'Add it' }).click()])
  await lists.getByLabel('Name').fill('Atlantis Day')
  await pick(lists, 'Landscape', 'ruins')
  await lists.getByRole('button', { name: 'Add' }).click()
  await expect(lists.getByRole('listitem').filter({ hasText: 'Atlantis Day' })).toBeVisible()
  await lists.close()

  await page.evaluate(() => dispatchEvent(new Event('focus')))
  await expect(page.getByLabel('Map')).toHaveText('Atlantis Day')
  await expect(page.getByLabel('Role')).toHaveText('Medic')
})

test('an entry is renamed, hidden and deleted', async ({ page }) => {
  await signIn(page, 'admin')
  await page.getByRole('link', { name: 'Roles and maps' }).click()
  const atlantis = page.getByRole('listitem').filter({ hasText: 'Atlantis' })
  await page.getByLabel('Name').fill('atlantis day')
  await pick(page, 'Landscape', 'ruins')
  await page.getByRole('button', { name: 'Add' }).click()
  await expect(page.getByRole('alert').filter({ hasText: '“Atlantis Day” is already in the list' })).toBeVisible()

  await atlantis.getByRole('button', { name: 'Edit' }).click()
  const form = page.getByRole('form', { name: 'Edit Atlantis Day' })
  await form.getByLabel('Name').fill('Atlantis Night')
  await expect(form.getByText('also reaches the matches already recorded')).toBeVisible()
  await form.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: 'Edit Atlantis Night' }).click()
  await page.getByRole('button', { name: 'Hide' }).click()
  await expect(atlantis).toContainText('hidden')
  await atlantis.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(atlantis).toHaveCount(0)
})

test('a member sees the lists, and cannot change them', async ({ page }) => {
  await signIn(page, 'player')
  await page.getByRole('link', { name: 'Roles and maps' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Foy Day' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0)
  await expect(page.getByLabel('Name')).toHaveCount(0)
})

test('each list has its own kinds', async ({ page }) => {
  await signIn(page, 'admin')
  await page.getByRole('link', { name: 'Roles and maps' }).click()
  for (const [list, kind, entry] of [['Types', 'Mode', 'Warfare'], ['Parties', 'Side', 'Germany'], ['Roles', 'Category', 'Sniper']] as const) {
    await page.getByRole('tab', { name: list }).click()
    await expect(page.getByLabel(kind)).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: entry }).first()).toBeVisible()
  }
})
