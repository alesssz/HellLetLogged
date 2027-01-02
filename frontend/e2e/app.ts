import type { Page } from '@playwright/test'

export async function signIn(page: Page, name: string, password = 'hellletlogged') {
  await page.goto('/')
  await page.getByLabel('Email').fill(`${name}@hellletlogged.local`)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

export const open = (page: Page, entry: string) => page.getByRole('banner').getByRole('link', { name: entry }).click()

/** A page of Stats, from the tabs beside the title. */
export async function openStats(page: Page, name: string) {
  await open(page, 'Stats')
  await page.getByRole('navigation', { name: 'Stats' }).getByRole('link', { name }).click()
}

/** From the header: a page without matches yet has a second link. Waits, or a file could be dropped on the page before. */
export async function openAdd(page: Page) {
  await open(page, 'Add matches')
  await page.getByRole('heading', { name: 'Add your matches' }).waitFor()
}

export const review = (page: Page) => page.getByRole('button', { name: 'Review the match' }).click()

export const menu = (page: Page) => page.getByRole('button', { name: 'Account' })

export async function choose(page: Page, item: string) {
  await menu(page).click()
  await page.getByRole('menuitem', { name: item }).click()
}

/** Chooses from a drop-down menu. */
export async function pick(page: Page, menu: string, option: string) {
  await page.getByRole('combobox', { name: menu, exact: true }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}
