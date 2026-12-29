import { entryOf, type ListEntry, type ListName, type Lists } from '@hell-let-logged/shared'
import { AppError } from '../errors'
import type { ListRepository } from '../repositories/lists'

export async function getLists(lists: ListRepository): Promise<Lists> {
  const entries = Object.entries(await lists.read())
  return Object.fromEntries(entries.map(([list, items]) => [list, items.toSorted((a, b) => a.name.localeCompare(b.name))])) as Lists
}

/** Two names that differ only in case, accents or punctuation would be the same for the import. */
function refuseTaken(entries: ListEntry[], name: string) {
  const taken = entryOf(entries, name)
  if (taken) throw new AppError(409, 'already_listed', `“${taken.name}” is already in the list`)
}

async function find(lists: ListRepository, list: ListName, name: string) {
  const entries: ListEntry[] = (await lists.read())[list]
  const entry = entries.find(entry => entry.name === name)
  if (!entry) throw new AppError(404, 'not_found', `“${name}” is not in the list`)
  return { entry, others: entries.filter(other => other !== entry) }
}

export async function addEntry(lists: ListRepository, list: ListName, entry: Omit<ListEntry, 'hidden'>): Promise<ListEntry> {
  refuseTaken((await lists.read())[list], entry.name)
  await lists.add(list, entry)
  return { ...entry, hidden: false }
}

export async function changeEntry(lists: ListRepository, list: ListName, name: string, changes: Partial<ListEntry>): Promise<ListEntry> {
  const { entry, others } = await find(lists, list, name)
  if (changes.name) refuseTaken(others, changes.name)
  await lists.change(list, name, changes)
  return { ...entry, ...changes }
}

export async function removeEntry(lists: ListRepository, list: ListName, name: string): Promise<void> {
  await find(lists, list, name)
  if (!await lists.remove(list, name)) {
    throw new AppError(409, 'in_use', `“${name}” is in use, so it cannot be deleted. You can hide it`)
  }
}
