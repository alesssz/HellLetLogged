'use client'

import { useState, type FormEvent } from 'react'
import { auth } from '@/lib/auth'
import { LandscapePage } from './access-pages'
import { Message } from './message'
import { Button } from './ui/button'
import { TextField } from './ui/text-field'

export function SignIn() {
  return (
    <LandscapePage
      time="dusk"
      title={(
        <>
          Hell Let
          {' '}
          <span className="block text-primary">Logged</span>
        </>
      )}
    >
      <p>Record your Hell Let Loose matches, and see how you play.</p>
      {process.env.TEST_SIGN_IN === 'true'
        ? <TestSignIn />
        : <p>Sign-in is not available yet.</p>}
    </LandscapePage>
  )
}

/** For the test users of the local stack: real users have no password. */
function TestSignIn() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError(null)
    const { error } = await auth.signInWithPassword({ email: String(form.get('email')), password: String(form.get('password')) })
    setBusy(false)
    if (error) setError(error.code === 'invalid_credentials' ? 'Email or password is wrong' : 'Sign-in failed. Try again')
  }

  return (
    <form onSubmit={event => void submit(event)} className="flex flex-col gap-4">
      <TextField id="email" label="Email" name="email" type="email" autoComplete="username" required />
      <TextField id="password" label="Password" name="password" type="password" autoComplete="current-password" required />
      <Message error={error} />
      <Button type="submit" disabled={busy}>Sign in</Button>
    </form>
  )
}
