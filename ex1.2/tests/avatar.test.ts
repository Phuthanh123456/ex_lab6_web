import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import request from 'supertest'
import { beforeEach, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import type { StoreAvatar } from '../src/media/avatar.js'
import { maxImageBytes } from '../src/media/images.js'

const png = readFileSync(new URL('./fixtures/avatar.png', import.meta.url))
const auth = 'Bearer accepted-fixture'
const verify = vi.fn(async (token: string) => {
  if (token !== 'accepted-fixture') throw new Error('Rejected fixture token')
  return { uid: 'verified-fixture-user' }
})
const storeAvatar = vi.fn<StoreAvatar>().mockResolvedValue('avatars/server-generated-fixture')
const reportFailure = vi.fn()
const app = createApp({ verify, sign: vi.fn(), storeAvatar, reportFailure })
const avatar = '/api/avatar'

beforeEach(() => vi.clearAllMocks())

it.each([['jpg', 'jpeg'], ['png', 'png'], ['webp', 'webp']])(
  'decodes valid %s and stores normalized bytes with the verified MIME and UID',
  async (extension, format) => {
    const input = readFileSync(new URL(`./fixtures/avatar.${extension}`, import.meta.url))
    const contentType = `image/${format}`
    const response = await request(app).post(avatar).set('Authorization', auth)
      .attach('avatar', input, { filename: 'ignored-extension.txt', contentType }).expect(201)
    const [uid, stored] = storeAvatar.mock.calls[0]
    expect(uid).toBe('verified-fixture-user')
    expect(stored.contentType).toBe(contentType)
    await expect(sharp(stored.bytes).metadata()).resolves.toMatchObject({ format, width: 32, height: 24 })
    expect(response.body).toEqual({
      objectKey: 'avatars/server-generated-fixture',
      contentType,
      size: stored.bytes.length,
    })
  },
)

it('rejects a file larger than the parser limit before storage', async () => {
  const oversized = Buffer.alloc(maxImageBytes + 1)
  png.copy(oversized)
  const response = await request(app).post(avatar).set('Authorization', auth)
    .attach('avatar', oversized, { filename: 'large.png', contentType: 'image/png' }).expect(413)
  expect(response.body.code).toBe('FILE_TOO_LARGE')
  expect(storeAvatar).not.toHaveBeenCalled()
})

it.each([
  { bytes: Buffer.from('ordinary text'), filename: 'avatar.png', contentType: 'image/png', status: 415, code: 'INVALID_MAGIC_BYTES' },
  { bytes: png, filename: 'avatar.jpg', contentType: 'image/jpeg', status: 415, code: 'INVALID_MAGIC_BYTES' },
  { bytes: png.subarray(0, 20), filename: 'avatar.png', contentType: 'image/png', status: 422, code: 'INVALID_IMAGE' },
  { bytes: Buffer.from('ordinary text'), filename: 'avatar.png', contentType: 'text/plain', status: 415, code: 'INVALID_MIME' },
])('rejects invalid image input as $code', async ({ bytes, filename, contentType, status, code }) => {
  const response = await request(app).post(avatar).set('Authorization', auth)
    .attach('avatar', bytes, { filename, contentType }).expect(status)
  expect(response.body.code).toBe(code)
  expect(storeAvatar).not.toHaveBeenCalled()
})

it('distinguishes an empty form from one without a multipart boundary', async () => {
  const empty = await request(app).post(avatar).set('Authorization', auth)
    .set('Content-Type', 'multipart/form-data; boundary=empty-form')
    .send('--empty-form--\r\n').expect(400)
  expect(empty.body.code).toBe('MISSING_FILE')

  const malformed = await request(app).post(avatar).set('Authorization', auth)
    .set('Content-Type', 'multipart/form-data').send('test form').expect(400)
  expect(malformed.body.code).toBe('MALFORMED_MULTIPART')
})

it('rejects unexpected file and text fields with 400', async () => {
  const wrongFile = await request(app).post(avatar).set('Authorization', auth)
    .attach('photo', png, { filename: 'avatar.png', contentType: 'image/png' }).expect(400)
  const textField = await request(app).post(avatar).set('Authorization', auth)
    .field('caption', 'ordinary text').expect(400)
  expect(wrongFile.body.code).toBe('UNEXPECTED_FIELD')
  expect(textField.body.code).toBe('UNEXPECTED_FIELD')
  expect(storeAvatar).not.toHaveBeenCalled()
})

it('rejects multiple avatar files with 400', async () => {
  const response = await request(app).post(avatar).set('Authorization', auth)
    .attach('avatar', png, { filename: 'first.png', contentType: 'image/png' })
    .attach('avatar', png, { filename: 'second.png', contentType: 'image/png' }).expect(400)
  expect(response.body.code).toBe('TOO_MANY_FILES')
  expect(storeAvatar).not.toHaveBeenCalled()
})

it('runs authentication before attempting multipart parsing', async () => {
  const missing = await request(app).post(avatar).set('Content-Type', 'multipart/form-data')
    .send('fixture').expect(401)
  const invalid = await request(app).post(avatar).set('Authorization', 'Bearer invalid-token')
    .set('Content-Type', 'multipart/form-data').send('fixture').expect(401)
  expect(missing.body.code).toBe('TOKEN_REQUIRED')
  expect(invalid.body.code).toBe('TOKEN_INVALID')
  expect(storeAvatar).not.toHaveBeenCalled()
})

it('returns a generic 502 when storage fails and logs no provider details', async () => {
  storeAvatar.mockRejectedValueOnce(new Error('internal provider detail'))
  const response = await request(app).post(avatar).set('Authorization', auth)
    .attach('avatar', png, { filename: 'avatar.png', contentType: 'image/png' }).expect(502)
  expect(response.body).toEqual({ code: 'STORAGE_FAILURE', message: 'Avatar storage could not complete the upload.' })
  expect(response.text).not.toContain('internal provider detail')
  expect(reportFailure.mock.calls).toEqual([[]])
})
