import type { RequestHandler } from 'express'
import { HttpError } from './errorHandler.js'

export type VerifyFirebaseIdToken = (token: string) => Promise<{ uid: string }>
export type MediaLocals = { uid: string }
export type MediaHandler = RequestHandler<Record<string, never>, unknown, unknown, unknown, MediaLocals>

export function verifyFirebaseToken(verify: VerifyFirebaseIdToken): MediaHandler {
  return async (request, response, next) => {
    const match = request.get('Authorization')?.match(/^Bearer +([^\s,]+)$/i)
    if (!match) throw new HttpError(401, 'TOKEN_REQUIRED', 'A Firebase Bearer token is required.')
    const verified = await verify(match[1]).catch(() => null)
    if (!verified?.uid) throw new HttpError(401, 'TOKEN_INVALID', 'The Firebase ID token is invalid.')
    response.locals.uid = verified.uid
    next()
  }
}
