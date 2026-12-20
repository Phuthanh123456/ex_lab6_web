import type { RequestHandler } from 'express'

export type VerifyIdToken = (token: string) => Promise<{ uid: string }>
export type AuthLocals = { authUid: string }

export function verifyFirebaseToken(verifyIdToken: VerifyIdToken): RequestHandler<
  Record<string, never>, unknown, unknown, unknown, AuthLocals
> {
  return async (request, response, next) => {
    const token = /^Bearer ([^\s,]+)$/i.exec(request.get('Authorization') ?? '')?.[1]
    if (!token) {
      response.set('WWW-Authenticate', 'Bearer').status(401).json({ message: 'A Firebase ID token is required.' })
      return
    }
    try {
      const { uid } = await verifyIdToken(token)
      if (!uid) throw new Error('Missing Firebase UID')
      response.locals.authUid = uid
    } catch {
      response.set('WWW-Authenticate', 'Bearer').status(401).json({ message: 'The Firebase ID token is invalid.' })
      return
    }
    next()
  }
}
