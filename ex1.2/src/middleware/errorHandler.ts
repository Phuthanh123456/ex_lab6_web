import type { ErrorRequestHandler } from 'express'
import { MulterError } from 'multer'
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
      if (error.status >= 500) reportFailure()
      response.status(error.status).json({ code: error.code, message: error.message })
      return
    }
    if (error instanceof MulterError) {
      switch (error.code) {
        case 'LIMIT_FILE_SIZE':
          response.status(413).json({ code: 'FILE_TOO_LARGE', message: 'Avatar files must be under the 5 MiB parser limit.' })
          return
        case 'LIMIT_UNEXPECTED_FILE':
        case 'LIMIT_FIELD_COUNT':
          response.status(400).json({ code: 'UNEXPECTED_FIELD', message: 'Only one file field named avatar is allowed.' })
          return
        case 'LIMIT_FILE_COUNT':
          response.status(400).json({ code: 'TOO_MANY_FILES', message: 'Only one avatar file is allowed.' })
          return
        case 'LIMIT_PART_COUNT':
          response.status(400).json({ code: 'TOO_MANY_PARTS', message: 'The multipart form has too many parts.' })
          return
        default:
          response.status(400).json({ code: 'MALFORMED_MULTIPART', message: 'The multipart form exceeds field limits or is malformed.' })
          return
      }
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
