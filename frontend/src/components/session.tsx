'use client'

import type { Lists, OwnProfile } from '@hell-let-logged/shared'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { ApiError } from '@/lib/api'
import { api, auth } from '@/lib/auth'
import { messageOf } from '@/lib/utils'
import { Failure, Loading, NotAMember } from './access-pages'
import { AppShell } from './app-shell'
import { SignIn } from './sign-in'

interface MemberData {
  profile: OwnProfile
  /** What the fields of a match can have. */
  lists: Lists
}

type State =
  | { status: 'loading' | 'signed-out' }
  | { status: 'refused', email: string }
  | { status: 'failed', message: string }
  | { status: 'member' } & MemberData

interface Session extends MemberData {
  update: (changes: Partial<MemberData>) => void
}

const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession needs a signed-in member')
  return session
}

const getLists = () => api<Lists>('GET', '/lists')

async function enter(email: string): Promise<State> {
  try {
    const [profile, lists] = await Promise.all([api<OwnProfile>('GET', '/me'), getLists()])
    return { status: 'member', profile, lists }
  } catch (error) {
    if (error instanceof ApiError && error.code === 'not_a_member') return { status: 'refused', email }
    if (error instanceof ApiError && error.code === 'signed_out') return { status: 'signed-out' }
    return { status: 'failed', message: messageOf(error) }
  }
}

/** Shows the pages only to members: everybody else sees how to get in, or why they cannot. */
export function SessionGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [user, setUser] = useState<{ id: string, email: string } | null>()

  useEffect(() => {
    const { data } = auth.onAuthStateChange((_event, session) => {
      // Supabase reports every renewed token: only a different user matters here.
      setUser((current) => {
        const id = session?.user.id
        if (!id) return null
        return current?.id === id ? current : { id, email: session.user.email ?? '' }
      })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return
    let current = true
    void enter(user.email).then((next) => {
      if (current) setState(next)
    })
    return () => {
      current = false
      setState({ status: 'loading' })
    }
  }, [user])

  const update = useCallback((changes: Partial<MemberData>) => {
    setState(state => state.status === 'member' ? { ...state, ...changes } : state)
  }, [])

  // A map missing from the lists is added in another tab, to keep the matches being recorded.
  useEffect(() => {
    if (state.status !== 'member') return
    const refresh = () => void getLists().then(lists => update({ lists }), () => undefined)
    addEventListener('focus', refresh)
    return () => removeEventListener('focus', refresh)
  }, [state.status, update])

  if (user === null) return <SignIn />
  switch (state.status) {
    case 'loading': return <Loading />
    case 'signed-out': return <SignIn />
    case 'refused': return <NotAMember email={state.email} />
    case 'failed': return <Failure message={state.message} />
    case 'member': return (
      <SessionContext value={{ profile: state.profile, lists: state.lists, update }}>
        <AppShell>{children}</AppShell>
      </SessionContext>
    )
  }
}
