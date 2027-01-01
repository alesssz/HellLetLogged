import type { DatabaseClient } from './session'

/** The clans a player follows, by the tag in their players' nicknames. */
export interface ClanRepository {
  /** Of the owner given: a member can also read those of who shares theirs. */
  tags: (userId: string) => Promise<string[]>
  add: (tag: string) => Promise<void>
  /** False when there was nothing to remove. */
  remove: (userId: string, tag: string) => Promise<boolean>
}

export function clanRepository(database: DatabaseClient): ClanRepository {
  return {
    tags: async (userId) => {
      const { data, error } = await database.from('clan_tags').select('tag').eq('user_id', userId)
      if (error) throw error
      return data.map(({ tag }) => tag)
    },
    add: async (tag) => {
      const { error } = await database.from('clan_tags').insert({ tag })
      if (error) throw error
    },
    remove: async (userId, tag) => {
      const { data, error } = await database.from('clan_tags').delete().eq('user_id', userId).eq('tag', tag).select('tag')
      if (error) throw error
      return data.length > 0
    },
  }
}
