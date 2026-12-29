import type { ListEntry, ListName, Lists } from '@hell-let-logged/shared'
import { FOREIGN_KEY_VIOLATION } from './error-codes'
import type { DatabaseClient } from './session'

/** The same for every player: everyone reads them, the administrator changes them. */
export interface ListRepository {
  read: () => Promise<Lists>
  add: (list: ListName, entry: Omit<ListEntry, 'hidden'>) => Promise<void>
  /** A new name also reaches the matches that have the entry. */
  change: (list: ListName, name: string, changes: Partial<ListEntry>) => Promise<void>
  /** False when a match or a role level, of any player, has the entry. */
  remove: (list: ListName, name: string) => Promise<boolean>
}

const TABLES = { map: 'maps', type: 'types', party: 'parties', role: 'roles' } as const satisfies Record<ListName, string>

export function listRepository(database: DatabaseClient): ListRepository {
  return {
    read: async () => {
      const lists = await Promise.all(Object.entries(TABLES).map(async ([list, table]) => {
        const { data, error } = await database.from(table).select('name, kind, hidden')
        if (error) throw error
        return [list, data]
      }))
      return Object.fromEntries(lists) as Lists
    },
    add: async (list, entry) => {
      const { error } = await database.from(TABLES[list]).insert(entry)
      if (error) throw error
    },
    change: async (list, name, changes) => {
      const { error } = await database.from(TABLES[list]).update(changes).eq('name', name)
      if (error) throw error
    },
    remove: async (list, name) => {
      const { error } = await database.from(TABLES[list]).delete().eq('name', name)
      if (error && error.code !== FOREIGN_KEY_VIOLATION) throw error
      return !error
    },
  }
}
