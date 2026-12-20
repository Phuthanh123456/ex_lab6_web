import { z } from 'zod'

export const maxUploadBytes = 5 * 1024 * 1024
export const uploadExtensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const
export const supportedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const

export const presignInput = z.object({
  mimeType: z.enum(supportedMimeTypes),
  size: z.number().int().min(1).max(maxUploadBytes),
})

export type PresignInput = z.infer<typeof presignInput>
