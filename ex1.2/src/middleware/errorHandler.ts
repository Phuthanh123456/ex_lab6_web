import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
  }
}

export function createErrorHandler(reportFailure: () => void): ErrorRequestHandler {
  return (error: unknown, _request, response, next) => {
    if (response.headersSent) {
      next(error)
      return
    }
    if (error instanceof HttpError) {
      if (error.status === 401) response.set('WWW-Authenticate', 'Bearer')
      response.status(error.status).json({ code: error.code, message: error.message })
      return
    }
    if (error instanceof ZodError) {
      response.status(400).json({ code: 'INVALID_METADATA', message: 'Provide a supported image MIME type and a size from 1 byte to 5 MiB.' })
      return
    }
    if (typeof error === 'object' && error && 'type' in error) {
      if (error.type === 'entity.parse.failed') {
        response.status(400).json({ code: 'INVALID_JSON', message: 'The request body must contain valid JSON.' })
        return
      }
      if (error.type === 'entity.too.large') {
        response.status(413).json({ code: 'BODY_TOO_LARGE', message: 'The JSON body is too large.' })
        return
      }
    }
    reportFailure()
    response.status(500).json({ code: 'INTERNAL_ERROR', message: 'The media request could not be completed.' })
  }
}
