import { randomUUID } from 'node:crypto'
import { S3Client } from '@aws-sdk/client-s3'
import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { createPresignUpload } from '../src/services/presignUpload.js'
import type { UploadGrantData } from '../src/services/presignUpload.js'
import { maxUploadBytes } from '../src/services/uploadPolicy.js'

const secretAccessKey = randomUUID()
const client = new S3Client({
  region: 'us-east-1',
  endpoint: 'http://127.0.0.1:9200',
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  credentials: { accessKeyId: randomUUID(), secretAccessKey },
})
const verifyIdToken = vi.fn(async (token: string) => {
  if (token !== 'accepted-fixture') throw new Error('Rejected fixture')
  return { uid: 'verified-owner' }
})
const saveGrant = vi.fn<(grant: UploadGrantData) => Promise<string>>().mockResolvedValue('grant-fixture')
const app = createApp({
  verifyIdToken,
  presignUpload: createPresignUpload({ client, bucket: 'unit-bucket', ttlSeconds: 120, saveGrant }),
  publishPost: vi.fn(),
})
const route = '/api/uploads/presign'
const metadata = { mimeType: 'image/png', size: 64 }

beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())
afterAll(() => client.destroy())

describe('authenticated upload presign', () => {
  it('rejects missing or malformed authorization without attempting verification', async () => {
    await request(app).post(route).send(metadata).expect(401).expect('WWW-Authenticate', 'Bearer')
    await request(app).post(route).set('Authorization', 'Basic rejected').send(metadata).expect(401)
    expect(verifyIdToken).not.toHaveBeenCalled()
    expect(saveGrant).not.toHaveBeenCalled()
  })

  it('rejects an invalid token without creating a grant', async () => {
    await request(app).post(route).set('Authorization', 'Bearer invalid').send(metadata).expect(401)
    expect(verifyIdToken).toHaveBeenCalledWith('invalid')
    expect(saveGrant).not.toHaveBeenCalled()
  })

  it.each([
    ['unsupported MIME', { mimeType: 'image/svg+xml', size: 64 }],
    ['missing MIME', { size: 64 }],
    ['zero bytes', { mimeType: 'image/png', size: 0 }],
    ['above the maximum', { mimeType: 'image/png', size: maxUploadBytes + 1 }],
    ['fractional size', { mimeType: 'image/png', size: 10.5 }],
    ['non-numeric JSON type', { mimeType: 'image/png', size: '64' }],
  ])('rejects %s', async (_description, body) => {
    await request(app).post(route).set('Authorization', 'Bearer accepted-fixture').send(body).expect(400)
    expect(saveGrant).not.toHaveBeenCalled()
  })

  it('returns a real SDK-signed URL tied to the verified owner, key and deadline', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-20T04:00:00.250Z'))
    const { body } = await request(app).post(route).set('Authorization', 'Bearer accepted-fixture')
      .send({ ...metadata, authorUid: 'untrusted', objectKey: 'untrusted.png' })
      .expect(201).expect('Cache-Control', 'no-store')
    expect(body).toMatchObject({
      uploadId: 'grant-fixture',
      expiresAt: '2026-12-20T04:02:00.000Z',
      headers: { 'Content-Type': 'image/png', 'If-None-Match': '*' },
    })
    const url = new URL(body.uploadUrl)
    expect(url.origin).toBe('http://127.0.0.1:9200')
    expect(url.pathname).toMatch(/^\/unit-bucket\/uploads\/[0-9a-f-]{36}\.png$/)
    expect(url.searchParams.get('X-Amz-Expires')).toBe('120')
    expect(url.searchParams.get('X-Amz-Date')).toBe('20261220T040000Z')
    expect(url.searchParams.get('X-Amz-SignedHeaders')?.split(';'))
      .toEqual(expect.arrayContaining(['content-type', 'content-length', 'if-none-match']))
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(body)).not.toContain(secretAccessKey)
    expect(saveGrant).toHaveBeenCalledOnce()
    expect(saveGrant).toHaveBeenCalledWith({
      ...metadata,
      ownerUid: 'verified-owner',
      objectKey: url.pathname.replace('/unit-bucket/', ''),
      expiresAt: new Date('2026-12-20T04:02:00.000Z'),
    })
  })
})
