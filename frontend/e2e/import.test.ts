import { MAX_WORKBOOK_BYTES } from '@hell-let-logged/shared'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { emptyTester } from '../../backend/test/local'
import { day, workbook, type Row } from '../../backend/test/workbook'
import { pick, signIn } from './app'

test.beforeAll(emptyTester)
test.afterAll(emptyTester)
test.describe.configure({ mode: 'serial' })

const openAdd = (page: Page) => page.getByRole('banner').getByRole('link', { name: 'Add matches' }).click()
const choosing = (page: Page, buffer: Buffer) => page.getByLabel('Import from Excel').setInputFiles({ name: 'matches.xlsx', mimeType: '', buffer })

const ROWS: Row[] = [
  ...['2026-09-26', '2026-09-27', '2026-09-28', '2026-05-10'].map(date => ({ Date: day(date) })),
  { Date: day('2026-10-06'), Role: 'Spotter' },
  { 'Date': day('2026-10-06'), 'Map': 'Foy Night', 'Role': 'Sniper', 'Infantry Kills': 30, 'Result': '0--5', 'Server': 'Iron Orchard #1' },
  { Date: day('2026-10-07'), Deaths: null },
]

test('a date can be kept as written, and a file dropped on the page', async ({ page }) => {
  await signIn(page, 'tester')
  await openAdd(page)
  const file = [...await workbook(['2026-10-07', '2026-10-08', '2026-09-10', '2026-10-10'].map(date => ({ Date: day(date) })))]
  const dataTransfer = await page.evaluateHandle((bytes) => {
    const transfer = new DataTransfer()
    transfer.items.add(new File([new Uint8Array(bytes)], 'matches.xlsx'))
    return transfer
  }, file)
  await page.getByRole('heading', { name: 'Add your matches' }).dispatchEvent('drop', { dataTransfer })
  await page.getByRole('radio', { name: '10 September 2026' }).check()
  await page.getByRole('button', { name: 'Import 4 matches' }).click()
  await expect(page.getByRole('status')).toContainText('4 matches imported, from 10 September 2026 to 10 October 2026')
  await emptyTester()
})

test('the history is previewed, imported and listed', async ({ page }) => {
  await signIn(page, 'tester')
  await expect(page.getByRole('heading', { name: 'No matches yet' })).toBeVisible()
  await openAdd(page)
  await choosing(page, await workbook(ROWS, { beside: true }))

  await expect(page.getByRole('heading', { name: '6 new matches' })).toBeVisible()
  await expect(page.getByText('From 26 September 2026 to 6 October 2026, with 2 role levels')).toBeVisible()
  await page.getByText('1 value corrected').click()
  await expect(page.getByText('Result was “0--5”, now “0-5”')).toBeVisible()
  await page.getByText('1 match left out').click()
  await expect(page.getByText('Deaths is missing')).toBeVisible()
  await expect(page.getByRole('group', { name: 'When did you play match 4?' }).getByRole('radio', { name: '5 October 2026' })).toBeChecked()
  await page.getByRole('button', { name: 'Import 6 matches' }).click()
  await expect(page.getByRole('status')).toContainText('6 matches imported')

  await page.getByRole('link', { name: 'See your matches' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(6)
  await expect(page.getByRole('listitem').first()).toContainText('Foy Night')
  await expect(page.getByText('Monday 5 October 2026')).toBeVisible()
})

test('the same file again adds nothing', async ({ page }) => {
  await signIn(page, 'tester')
  await openAdd(page)
  await choosing(page, await workbook(ROWS, { beside: true }))
  await expect(page.getByText('Nothing new here')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Import' })).toHaveCount(0)
})

test('every page shares one column on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  const left = async (title: string) => (await page.getByRole('heading', { name: title }).boundingBox())?.x
  await signIn(page, 'tester')
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()
  const column = await left('Your matches')
  for (const [path, title] of [['/matches/new', 'Add your matches'], ['/lists', 'Maps'], ['/allowlist', 'Allowlist']] as const) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    expect(await left(title)).toBe(column)
  }
})

test('pages opened from another lead back from the same place', async ({ page }) => {
  const matches = page.getByRole('link', { name: '← Your matches' })
  await signIn(page, 'tester')
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()
  await expect(page.getByText('← ')).toHaveCount(0)
  await page.goto('/export')
  await expect(page.getByLabel('From match')).toBeVisible()
  await expect(page.getByText('← ')).toHaveCount(0)
  await page.goto('/matches/new')
  await expect(page.getByRole('heading', { name: 'Add your matches' })).toBeVisible()
  const place = await matches.boundingBox()
  expect(place?.x).toBe((await page.getByRole('heading', { name: 'Add your matches' }).boundingBox())?.x)
  await choosing(page, await workbook(ROWS))
  const adding = page.getByRole('button', { name: '← Add matches' })
  expect(await adding.boundingBox()).toMatchObject({ x: place?.x, y: place?.y })
  await adding.click()
  await expect(page.getByRole('heading', { name: 'Add your matches' })).toBeVisible()
  await page.goto('/matches/1')
  await page.getByText('Every value').click()
  await page.mouse.wheel(0, 2000)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  expect(await matches.boundingBox()).toEqual(place)
  await matches.click()
  await expect(page.getByRole('heading', { name: 'Your matches' })).toBeVisible()
})

const filters = (page: Page) => page.getByRole('complementary', { name: 'Filters' })

test('matches are searched, filtered and sorted', async ({ page }) => {
  await signIn(page, 'tester')
  const matches = page.getByRole('listitem')
  await expect(filters(page).getByRole('button', { expanded: true })).toHaveCount(0)
  const top = async (part: Locator) => (await part.boundingBox())?.y
  expect(await top(filters(page))).toBe(await top(page.getByRole('searchbox', { name: 'Search' })))
  await page.getByRole('searchbox', { name: 'Search' }).fill('orchard')
  await expect(matches).toHaveCount(1)
  await page.getByRole('searchbox', { name: 'Search' }).fill('')
  await filters(page).getByRole('button', { name: 'Role Any' }).click()
  await filters(page).getByRole('button', { name: 'Medic 4' }).click()
  await expect(matches).toHaveCount(4)
  await filters(page).getByRole('button', { name: 'Sniper 1' }).click()
  await expect(matches).toHaveCount(5)
  await expect(filters(page).getByRole('button', { name: 'Role Medic +1' })).toBeVisible()
  await filters(page).getByRole('button', { name: 'Sniper 1' }).click()
  await filters(page).getByRole('button', { name: 'Map Any' }).click()
  await expect(filters(page).getByRole('button', { name: 'Foy 0' })).toBeDisabled()
  await filters(page).getByRole('button', { name: 'Clear role' }).click()
  await filters(page).getByRole('button', { name: 'Foy 1' }).click()
  await expect(matches).toHaveCount(1)
  await filters(page).getByRole('button', { name: 'Clear filters' }).click()
  await pick(page, 'Sort', 'Oldest first')
  await expect(matches.last()).toContainText('Foy Night')
})

test('a category, a year and a server are chosen', async ({ page }) => {
  await signIn(page, 'tester')
  const matches = page.getByRole('listitem')
  await filters(page).getByRole('button', { name: 'Role Any' }).click()
  const recon = filters(page).getByRole('region', { name: 'Recon' })
  await recon.getByRole('button', { name: 'All' }).click()
  await expect(matches).toHaveCount(2)
  await recon.getByRole('button', { name: 'None' }).click()
  await expect(matches).toHaveCount(6)

  await filters(page).getByRole('button', { name: 'Period Any' }).click()
  await filters(page).getByRole('button', { name: '6 2026' }).click()
  await expect(filters(page).getByRole('button', { name: 'Period 2026' })).toBeVisible()
  await expect(matches).toHaveCount(6)

  await filters(page).getByRole('button', { name: 'Server Any' }).click()
  const server = filters(page).getByRole('searchbox', { name: 'Find a server' })
  await server.fill('nowhere')
  await expect(filters(page).getByText('No server with that name.')).toBeVisible()
  await server.fill('orchard')
  await filters(page).getByRole('button', { name: 'Iron Orchard #1 1' }).click()
  await expect(matches).toHaveCount(1)
})

test('the filters are still there after opening a match', async ({ page }) => {
  await signIn(page, 'tester')
  const matches = page.getByRole('listitem')
  await filters(page).getByRole('button', { name: 'Map Any' }).click()
  await filters(page).getByRole('button', { name: 'Foy 1' }).click()
  await expect(page.getByText('1 match, 0% won')).toBeVisible()
  await matches.getByRole('link').click()
  await expect(page.getByText('Match 6,')).toBeVisible()
  await page.goBack()
  await expect(filters(page).getByRole('button', { name: 'Map Foy' })).toBeVisible()
  await expect(matches).toHaveCount(1)
  await matches.getByRole('link').click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('textbox', { name: 'Note' }).fill('A long night')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('button', { name: 'Save anyway' }).click()
  await expect(page.getByText('Saved')).toBeVisible()
  await page.getByRole('link', { name: 'Your matches' }).click()
  await expect(matches).toHaveCount(1)
})

test('on a phone the filters open over the matches', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await signIn(page, 'tester')
  await expect(filters(page)).toBeHidden()
  await page.getByRole('button', { name: 'Filters' }).click()
  const sheet = page.getByRole('dialog', { name: 'Filters' })
  await sheet.getByRole('button', { name: 'Map Any' }).click()
  await sheet.getByRole('button', { name: 'Foy 1' }).click()
  await sheet.getByRole('button', { name: 'See 1 match' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name: 'Remove Foy' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(6)
})

test('names that are not in the lists come first, and their matches stay out', async ({ page }) => {
  await signIn(page, 'tester')
  await openAdd(page)
  await choosing(page, await workbook([{ Match: 101, Map: 'Atlantis Day' }, { Match: 102, Map: 'Atlantis Day' }, { Match: 103 }]))
  await expect(page.getByRole('heading', { name: '1 name not in the lists' })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Atlantis Day' }).first()).toContainText('2 matches')
  await expect(page.getByRole('button', { name: 'Import 1 match' })).toBeVisible()
})

test('a file that cannot be imported is explained', async ({ page }) => {
  await signIn(page, 'tester')
  await openAdd(page)
  await choosing(page, Buffer.from('x'))
  await expect(page.getByRole('alert').filter({ hasText: 'not an Excel workbook' })).toBeVisible()
  await choosing(page, Buffer.alloc(MAX_WORKBOOK_BYTES + 1))
  await expect(page.getByRole('alert').filter({ hasText: 'larger than' })).toBeVisible()
  await page.getByLabel('Import from Excel').setInputFiles({ name: 'matches.csv', mimeType: 'text/csv', buffer: Buffer.from('x') })
  await expect(page.getByRole('alert').filter({ hasText: 'Only screenshots and Excel workbooks' })).toBeVisible()
})

test('matches and import fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  await signIn(page, 'tester')
  await expect(page.getByRole('listitem').first()).toBeVisible()
  expect(await overflow()).toBe(0)
  await openAdd(page)
  await choosing(page, await workbook([...ROWS.slice(0, 5), { ...ROWS[5], Date: day('2026-01-01') }]))
  await expect(page.getByText('Nothing new here')).toBeVisible()
  expect(await overflow()).toBe(0)
})

test('a match recorded before the history leaves it its number', async ({ page }) => {
  await emptyTester()
  await signIn(page, 'tester')
  const importing = async (rows: Row[]) => {
    await openAdd(page)
    await choosing(page, await workbook(rows))
  }
  await importing([{ 'Date': day('2026-12-28'), 'Map': 'Foy Night', 'Role': 'Sniper', 'Result': '0-5', 'Infantry Kills': 30, 'Deaths': 7 }])
  await page.getByRole('button', { name: 'Import 1 match' }).click()
  await page.getByRole('link', { name: 'See your matches' }).click()

  await importing([{}, {}])
  const question = page.getByRole('group', { name: 'Match 1 is two different matches' })
  await expect(question).toContainText('Foy Night, 0-5, 28 December 2026')
  await expect(question).toContainText('Kursk Day, 3-2, 1 January 2026')
  await expect(question.getByText('Keep both')).toBeInViewport({ ratio: 1 })
  const [title, back] = await Promise.all([page.getByRole('heading', { name: '2 new matches' }), page.getByRole('button', { name: '← Add matches' })].map(item => item.boundingBox()))
  expect(title?.x).toBe(back?.x)
  await question.getByRole('radio', { name: 'Leave out' }).check()
  await expect(page.getByRole('button', { name: 'Import 1 match' })).toBeVisible()
  await question.getByRole('radio', { name: 'Keep both' }).check()
  await page.setViewportSize({ width: 360, height: 740 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  await page.getByRole('button', { name: 'Import 2 matches' }).click()
  await expect(page.getByRole('status')).toContainText('2 matches imported, on 1 January 2026')
  await expect(page.getByText('Match 1 is now match 3.')).toBeVisible()
  await page.getByRole('link', { name: 'See your matches' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(3)
  await expect(page.getByRole('listitem').first()).toContainText('Foy Night')
})

test('a match being entered waits for an import, and takes the next number after it', async ({ page }) => {
  await emptyTester()
  await signIn(page, 'tester')
  await openAdd(page)
  await page.getByRole('button', { name: 'Enter by hand' }).click()
  await expect(page.getByLabel('Match', { exact: true })).toHaveValue('1')
  await page.getByLabel('Infantry kills').fill('12')
  await choosing(page, await workbook([{}, {}]))
  await page.getByRole('button', { name: '← Add matches' }).click()
  await expect(page.getByLabel('Infantry kills')).toHaveValue('12')
  await choosing(page, await workbook([{}, {}]))
  await page.getByRole('button', { name: 'Import 2 matches' }).click()
  await page.getByRole('button', { name: 'Add more' }).click()
  await expect(page.getByLabel('Infantry kills')).toHaveValue('12')
  await expect(page.getByLabel('Match', { exact: true })).toHaveValue('3')
})
