import { auth } from './auth'

/** Leaves this browser only: the other devices of the user stay signed in. */
export async function signOut(): Promise<void> {
  await auth.signOut({ scope: 'local' })
}
