import { randomUUID } from 'node:crypto'
import { z } from 'zod'

export async function createLocalAccount(host: string) {
  if (!/^(?:127\.0\.0\.1|localhost):\d+$/.test(host)) throw new Error('Expected a local Auth Emulator.')
  const email = `studio-${randomUUID()}@example.test`
  const password = randomUUID()
  const response = await fetch(
    `http://${host}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=emulator-fixture`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  )
  if (!response.ok) throw new Error(`Auth Emulator sign-up failed (HTTP ${response.status}).`)
  const account = z.object({ idToken: z.string(), localId: z.string() }).parse(await response.json())
  return { ...account, email, password }
}
