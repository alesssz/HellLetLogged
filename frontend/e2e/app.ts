import type { Page } from '@playwright/test'

export async function signIn(page: Page, name: string, password = 'hellletlogged') {
  await page.goto('/')
  await page.getByLabel('Email').fill(`${name}@hellletlogged.local`)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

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
