/** The commit identity hook, run with an author and a committer given through Git's environment. */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const HOOK = fileURLToPath(new URL('../../.githooks/pre-commit', import.meta.url))
const NOREPLY = '32982604+alesssz@users.noreply.github.com'
const OTHER = 'someone@example.com'

function runHook(author, committer) {
  return spawnSync('sh', [HOOK], {
    encoding: 'utf8',
    env: { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: author, GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: committer },
  })
}

it('lets the noreply address through', () => {
  expect(runHook(NOREPLY, NOREPLY).status).toBe(0)
})

it.each([
  ['author', OTHER, NOREPLY],
  ['committer', NOREPLY, OTHER],
])('refuses another address as the %s', (_, author, committer) => {
  const { status, stderr } = runHook(author, committer)
  expect(status).toBe(1)
  expect(stderr).toContain(`expected <${NOREPLY}>`)
})
