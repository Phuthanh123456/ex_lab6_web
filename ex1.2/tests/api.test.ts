import { randomUUID } from 'node:crypto'
import { S3Client } from '@aws-sdk/client-s3'
import request from 'supertest'
import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { createSigner } from '../src/media/signing.js'

const secret = randomUUID()
const storage = new S3Client({
  region: 'us-east-1',
  endpoint: 'http://127.0.0.1:9300',
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  credentials: { accessKeyId: randomUUID(), secretAccessKey: secret },
})
const verify = vi.fn(async (token: string) => {
  if (token !== 'local-test-token') throw new Error('invalid fixture')
  return { uid: 'signed-test-owner' }
})
const sign = vi.fn(createSigner(storage, 'test-signed-uploads', 300))
const reportFailure = vi.fn()
const api = createApp({ verify, sign, reportFailure })
const route = '/api/uploads/presign'
const authHeader = 'Bearer local-test-token'
const valid = { contentType: 'image/png', size: 68 }

beforeEach(() => vi.clearAllMocks())
afterAll(() => storage.destroy())

it('guards signing and the reserved avatar endpoint', async () => {
  await request(api).post(route).send(valid).expect(401).expect('WWW-Authenticate', 'Bearer')
  await request(api).post('/api/uploads/avatar').expect(401)
  expect(verify).not.toHaveBeenCalled()
  await request(api).post(route).set('Authorization', 'Bearer bad-token').send(valid).expect(401)
  await request(api).post('/api/uploads/avatar').set('Authorization', 'Bearer bad-token').expect(401)
  await request(api).post('/api/uploads/avatar').set('Authorization', authHeader).expect(501)
  expect(sign).not.toHaveBeenCalled()
})

it.each([
  { contentType: 'image/svg+xml', size: 68 },
  { contentType: 'text/plain', size: 68 },
  { contentType: 'image/png', size: 0 },
  { contentType: 'image/png', size: 5 * 1024 * 1024 + 1 },
  { contentType: 'image/png', size: '68' },
  { contentType: 'image/png', size: 68, objectKey: 'client-assigned' },
  { contentType: 'image/png', size: 68, authorUid: 'client-assigned' },
  { contentType: 'image/png', size: 68, expiresIn: 900 },
])('rejects invalid metadata before signing (%j)', async (metadata) => {
  const response = await request(api).post(route).set('Authorization', authHeader).send(metadata).expect(400)
  expect(response.body.code).toBe('INVALID_METADATA')
  expect(sign).not.toHaveBeenCalled()
})

it('returns an SDK-signed PUT scoped to the verified owner and required request headers', async () => {
  const first = await request(api).post(route).set('Authorization', authHeader).send(valid)
    .expect(201).expect('Cache-Control', 'no-store')
  const second = await request(api).post(route).set('Authorization', authHeader).send(valid).expect(201)
  expect(sign).toHaveBeenCalledWith('signed-test-owner', valid)
  const prefix = Buffer.from('signed-test-owner').toString('base64url')
  expect(first.body.objectKey).toMatch(new RegExp(`^posts/${prefix}/[a-f0-9-]{36}\\.png$`))
  expect(second.body.objectKey).not.toBe(first.body.objectKey)
  expect(first.body.headers).toEqual({ 'Content-Type': 'image/png' })
  expect(first.body.expiresIn).toBe(300)
  const signed = new URL(first.body.uploadUrl)
  expect(signed.pathname).toBe(`/test-signed-uploads/${first.body.objectKey}`)
  expect(signed.searchParams.get('X-Amz-Expires')).toBe('300')
  expect(signed.searchParams.get('X-Amz-Signature')).toMatch(/^[a-f0-9]{64}$/)
  expect(signed.searchParams.get('X-Amz-SignedHeaders')?.split(';')).toEqual(
    expect.arrayContaining(['content-type', 'content-length', 'host']),
  )
  expect(first.text).not.toContain(secret)
  expect(() => createSigner(storage, 'test-signed-uploads', 301)).toThrow('300 seconds')
})

it('forwards async signer errors to the central handler without exposing the original error', async () => {
  sign.mockRejectedValueOnce(new Error(`SDK failure with ${secret}`))
  const response = await request(api).post(route).set('Authorization', authHeader).send(valid).expect(500)
  expect(response.body).toEqual({ code: 'INTERNAL_ERROR', message: 'The media request could not be completed.' })
  expect(response.text).not.toContain(secret)
  expect(reportFailure).toHaveBeenCalledOnce()
  expect((await request(api).post(route).set('Authorization', authHeader).send(valid)).status).toBe(201)
})

it('reports JSON parser errors through the same error middleware', async () => {
  const response = await request(api).post(route).set('Authorization', authHeader)
    .set('Content-Type', 'application/json').send('{broken').expect(400)
  expect(response.body.code).toBe('INVALID_JSON')
  expect(sign).not.toHaveBeenCalled()
})
