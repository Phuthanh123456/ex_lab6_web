import { randomUUID } from 'node:crypto'

const extensions = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as const
export type ImageType = keyof typeof extensions
export const imageTypes = ['image/png', 'image/jpeg', 'image/webp'] as const
export const maxImageBytes = 5 * 1024 * 1024

export function isImageType(value: string): value is ImageType {
  return Object.hasOwn(extensions, value)
}

export function imageKey(scope: 'posts' | 'avatars', uid: string, contentType: ImageType) {
  const authorPath = Buffer.from(uid, 'utf8').toString('base64url')
  return `${scope}/${authorPath}/${randomUUID()}.${extensions[contentType]}`
}
