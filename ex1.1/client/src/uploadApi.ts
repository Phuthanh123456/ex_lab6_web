import { z } from 'zod'

const apiBase = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '')
const mimeTypes = ['image/png', 'image/jpeg', 'image/webp'] as const
const mimeSchema = z.enum(mimeTypes)
const uploadGrant = z.object({
  uploadId: z.string().regex(/^[a-f0-9]{24}$/i),
  uploadUrl: z.url({ protocol: /^https?$/ }),
  expiresAt: z.iso.datetime(),
  headers: z.object({ 'Content-Type': mimeSchema, 'If-None-Match': z.literal('*') }),
})
const publishedPost = z.object({
  id: z.string(),
  caption: z.string(),
  createdAt: z.iso.datetime(),
  mediaUrl: z.url({ protocol: /^https?$/ }),
})
export type PublishedPost = z.infer<typeof publishedPost>
export const acceptedImages = mimeTypes.join(',')
export const maxUploadBytes = 5 * 1024 * 1024

export function validateFile(file: File): string {
  if (!mimeSchema.safeParse(file.type).success) return 'Choose a JPEG, PNG or WebP image.'
  if (file.size === 0 || file.size > maxUploadBytes) return 'Choose a non-empty image up to 5 MiB.'
  return ''
}

async function postJson(path: string, payload: object, token: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(`${apiBase}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
  const json: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const failure = z.object({ message: z.string() }).safeParse(json)
    throw new Error(failure.success ? failure.data.message : 'The application API could not complete the request.')
  }
  return json
}

export async function requestUpload(file: File, token: string, signal: AbortSignal) {
  const result = uploadGrant.safeParse(await postJson(
    '/uploads/presign', { mimeType: file.type, size: file.size }, token, signal,
  ))
  if (!result.success || result.data.headers['Content-Type'] !== file.type) {
    throw new Error('The application API returned an invalid upload grant.')
  }
  return result.data
}

export async function uploadBinary(file: File, grant: z.infer<typeof uploadGrant>, signal: AbortSignal) {
  const response = await fetch(grant.uploadUrl, {
    method: 'PUT',
    body: file,
    headers: grant.headers,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal,
  }).catch((error: unknown) => {
    if (signal.aborted) throw error
    throw new Error('Could not reach storage. Check the connection and try again.')
  })
  await response.body?.cancel()
  if (!response.ok) throw new Error(`Storage rejected the upload (HTTP ${response.status}).`)
}

export async function publishPost(uploadId: string, caption: string, token: string, signal: AbortSignal) {
  const result = publishedPost.safeParse(await postJson('/posts', { uploadId, caption }, token, signal))
  if (!result.success) throw new Error('The application API returned an invalid post.')
  return result.data
}
