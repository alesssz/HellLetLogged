import { expect, test } from '@playwright/test'
import { choose, menu, open, signIn } from './app'

test('site and API answer on the same address', async ({ page, request }) => {
  const health = await request.get('/api/health')
  expect(await health.json()).toEqual({ status: 'ok' })
  expect((await request.get('/api/me')).status()).toBe(401)
  await page.goto('/')
  await expect(page).toHaveTitle('Hell Let Logged')
  await expect(page.getByText('unofficial')).toBeVisible()
})

test('no page shows anything to who is signed out', async ({ page }) => {
  for (const path of ['/', '/matches', '/matches/new', '/matches/1', '/players', '/players/x/matches', '/export', '/profile', '/lists', '/allowlist']) {
    await page.goto(path)
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
    await expect(menu(page)).toHaveCount(0)
  }
})

test('a wrong password is explained', async ({ page }) => {
  await signIn(page, 'player', 'wrong')
  await expect(page.getByRole('alert').filter({ hasText: 'Email or password' })).toBeVisible()
})

test('a member gets in, stays in, and gets out', async ({ page }) => {
  await signIn(page, 'player')
  await expect(page.getByRole('heading', { name: 'matches' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'matches' })).toBeVisible()
  await menu(page).click()
  await expect(page.getByRole('menuitem')).toHaveText(['Export', 'Profile', 'Sign out'])
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})

test('a member changes their name and their sharing', async ({ page }) => {
  await signIn(page, 'player')
  await choose(page, 'Profile')
  const sharing = page.getByRole('switch', { name: 'Share my matches' })
  await expect(sharing).not.toBeChecked()
  await page.getByLabel('Name').fill('Vera')
  await sharing.click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
  await expect(page.getByRole('heading', { name: 'Vera' })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Name')).toHaveValue('Vera')
  await expect(sharing).toBeChecked()

  await page.getByLabel('Name').fill('New player')
  await sharing.click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
})

test('whoever is not on the allowlist sees why, and can leave', async ({ page }) => {
  await signIn(page, 'outsider')
  await expect(page.getByRole('heading', { name: 'You are not on the list yet' })).toBeVisible()
  await expect(page.getByText('outsider@hellletlogged.local')).toBeVisible()
  await expect(menu(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'You are not on the list yet' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})

test('the allowlist is only for the administrator', async ({ page }) => {
  await signIn(page, 'player')
  await expect(menu(page)).toBeVisible()
  await page.goto('/allowlist')
  await expect(page.getByText('Only the administrator can see this page')).toBeVisible()
})

test('the administrator adds and removes an email', async ({ page }) => {
  await signIn(page, 'admin')
  await choose(page, 'Allowlist')
  await page.getByLabel('Email').fill('Friend@Example.test')
  await page.getByRole('button', { name: 'Add' }).click()
  const friend = page.getByRole('listitem').filter({ hasText: 'friend@example.test' })
  await expect(friend).toBeVisible()

  await page.getByLabel('Email').fill('friend@example.test')
  await page.getByRole('button', { name: 'Add' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'already on the allowlist' })).toBeVisible()

  await friend.getByRole('button', { name: 'Remove' }).click()
  await expect(friend).toHaveCount(0)
  await expect(page.getByRole('listitem').filter({ hasText: 'admin@hellletlogged.local' }).getByRole('button')).toHaveCount(0)
})

test('every page fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  expect(await overflow()).toBe(0)
  await signIn(page, 'admin')
  await choose(page, 'Profile')
  await expect(page.getByLabel('Name')).toBeVisible()
  expect(await overflow()).toBe(0)
  await choose(page, 'Allowlist')
  await expect(page.getByRole('listitem').first()).toBeVisible()
  expect(await overflow()).toBe(0)
  await open(page, 'Lists')
  await page.getByRole('button', { name: 'Edit Foy Day' }).click()
  expect(await overflow()).toBe(0)
})

test('the menu fits phones and tablets', async ({ page }) => {
  await signIn(page, 'admin')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const width of [360, 640, 1024, 1280]) {
    await page.setViewportSize({ width, height: 740 })
    await expect(nav).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
    expect(await nav.evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0)
  }
})
