import { randomUUID } from 'node:crypto'
import { CreateBucketCommand, DeleteBucketCommand, DeleteObjectCommand, HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import type { S3Client } from '@aws-sdk/client-s3'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { createConnection } from 'mongoose'
import type { Connection } from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { assertLocalStorage } from '../scripts/localStorage.js'
import { readConfig } from '../src/config/env.js'
import type { ServerConfig } from '../src/config/env.js'
import { createStorageClient } from '../src/config/storage.js'
import { createUploadGrantModel } from '../src/models/uploadGrant.js'
import { createPostModel } from '../src/models/post.js'
import { startServer } from '../src/startServer.js'
import { createLocalAccount } from './localAuth.js'

const executePut = process.env.LOCAL_STORAGE_PUT === 'true'
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5+jv0AAAAASUVORK5CYII=',
  'base64',
)
let mongo: MongoMemoryServer | undefined
let database: Connection | undefined
let running: Awaited<ReturnType<typeof startServer>> | undefined
let storage: S3Client | undefined
let createdBucket: string | undefined
const createdKeys = new Set<string>()
let config: ServerConfig

beforeAll(async () => {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST
  if (!host || !/^(?:127\.0\.0\.1|localhost):\d+$/.test(host)) {
    throw new Error('Run Firebase Auth Emulator and configure its loopback host before this suite.')
  }
  mongo = await MongoMemoryServer.create({ binary: { version: '8.0.17' } })
  config = readConfig({
    MONGODB_URI: mongo.getUri('campus_media_integration'),
    NODE_ENV: 'test',
    PORT: '0',
    FIREBASE_AUTH_MODE: 'emulator',
    FIREBASE_PROJECT_ID: 'demo-campus-media',
    FIREBASE_AUTH_EMULATOR_HOST: host,
    S3_REGION: executePut ? process.env.S3_REGION : 'us-east-1',
    S3_BUCKET: `studio-integration-${randomUUID()}`,
    S3_ENDPOINT: executePut ? process.env.S3_ENDPOINT : 'http://127.0.0.1:9200',
    S3_FORCE_PATH_STYLE: 'true',
    S3_ACCESS_KEY_ID: executePut ? process.env.S3_ACCESS_KEY_ID : randomUUID(),
    S3_SECRET_ACCESS_KEY: executePut ? process.env.S3_SECRET_ACCESS_KEY : randomUUID(),
  })
  if (executePut) {
    assertLocalStorage(config)
    storage = createStorageClient(config)
    await storage.send(new CreateBucketCommand({ Bucket: config.S3_BUCKET }))
    createdBucket = config.S3_BUCKET
  }
  running = await startServer(config)
  database = await createConnection(config.MONGODB_URI).asPromise()
}, 180_000)

afterAll(async () => {
  try {
    if (storage && createdBucket) {
      for (const key of createdKeys) await storage.send(new DeleteObjectCommand({ Bucket: createdBucket, Key: key }))
      await storage.send(new DeleteBucketCommand({ Bucket: createdBucket }))
    }
  } finally {
    storage?.destroy()
    try {
      await Promise.all([running?.close(), database?.close()])
    } finally {
      await mongo?.stop()
    }
  }
})

it('verifies an Auth Emulator token through the server bootstrap and persists its MongoDB grant', async () => {
  if (!running || !database) throw new Error('Integration server was not started.')
  const emulator = config.FIREBASE_AUTH_EMULATOR_HOST ?? ''
  const account = await createLocalAccount(emulator)
  const stranger = await createLocalAccount(emulator)

  await request(running.server).get('/api/health').expect(200)
  const route = '/api/uploads/presign'
  const metadata = { mimeType: 'image/png', size: png.byteLength }
  await request(running.server).post(route).send(metadata).expect(401)
  await request(running.server).post(route).set('Authorization', 'Bearer invalid').send(metadata).expect(401)
  const { body } = await request(running.server).post(route)
    .set('Authorization', `Bearer ${account.idToken}`)
    .send({ ...metadata, authorUid: 'untrusted-author' }).expect(201)
  const issued = z.object({
    uploadId: z.string(),
    uploadUrl: z.url(),
    expiresAt: z.iso.datetime(),
    headers: z.object({ 'Content-Type': z.literal('image/png'), 'If-None-Match': z.literal('*') }),
  }).parse(body)
  const grants = createUploadGrantModel(database)
  const grant = await grants.findById(issued.uploadId).orFail()
  expect(grant.ownerUid).toBe(account.localId)
  expect(grant.mimeType).toBe(metadata.mimeType)
  expect(grant.size).toBe(metadata.size)
  expect(grant.expiresAt.toISOString()).toBe(issued.expiresAt)
  expect(new URL(issued.uploadUrl).pathname).toBe(`/${config.S3_BUCKET}/${grant.objectKey}`)
  await expect(grants.collection.indexes()).resolves.toContainEqual(
    expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }),
  )
  const posts = createPostModel(database)
  const server = running.server
  const completion = { uploadId: issued.uploadId, caption: '  A campus photo.  ' }
  const submit = (token: string, body: object = completion) => request(server).post('/api/posts')
    .set('Authorization', `Bearer ${token}`).send(body)
  await request(server).post('/api/posts').send(completion).expect(401)
  await submit(stranger.idToken).expect(403)
  await submit(account.idToken, { ...completion, cdnUrl: 'https://example.test/other-image' })
    .expect(400)
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(grant.expiresAt.getTime() + 1000))
    await submit(account.idToken).expect(410)
  } finally {
    vi.useRealTimers()
  }
  if (storage) await submit(account.idToken).expect(422)
  expect(await posts.countDocuments()).toBe(0)

  if (storage) {
    const incorrect = await request(server).post(route).set('Authorization', `Bearer ${account.idToken}`)
      .send(metadata).expect(201)
    const incorrectGrant = await grants.findById(incorrect.body.uploadId).orFail()
    createdKeys.add(incorrectGrant.objectKey)
    const wrongObject = { Bucket: config.S3_BUCKET, Key: incorrectGrant.objectKey }
    await storage.send(new PutObjectCommand({ ...wrongObject, Body: png, ContentType: 'image/jpeg' }))
    await submit(account.idToken, { uploadId: incorrect.body.uploadId, caption: '' }).expect(422)
    await storage.send(new PutObjectCommand({ ...wrongObject, Body: png.subarray(0, 8), ContentType: 'image/png' }))
    await submit(account.idToken, { uploadId: incorrect.body.uploadId, caption: '' }).expect(422)
    expect(await posts.countDocuments()).toBe(0)

    createdKeys.add(grant.objectKey)
    const put = () => fetch(issued.uploadUrl, {
      method: 'PUT',
      headers: issued.headers,
      body: new Blob([Uint8Array.from(png)], { type: metadata.mimeType }),
    })
    const uploaded = await put()
    expect(uploaded.status).toBe(200)
    await expect(storage.send(new HeadObjectCommand({ Bucket: config.S3_BUCKET, Key: grant.objectKey })))
      .resolves.toMatchObject({ ContentLength: png.byteLength, ContentType: metadata.mimeType })
    const repeated = await put()
    expect(repeated.status).toBe(412)
    await repeated.body?.cancel()

    const completions = await Promise.all([submit(account.idToken), submit(account.idToken)])
    expect(completions.map(({ status }) => status).sort()).toEqual([201, 409])
    const published = completions.find(({ status }) => status === 201)?.body
    expect(published).toMatchObject({ caption: 'A campus photo.', mediaUrl: expect.any(String) })
    const read = await fetch(published.mediaUrl)
    expect(read.status).toBe(200)
    expect(Buffer.from(await read.arrayBuffer())).toEqual(png)
    const stored = await posts.findOne({ uploadId: issued.uploadId }).orFail()
    expect(stored.authorUid).toBe(account.localId)
    expect(stored.mediaKey).toBe(grant.objectKey)
    expect(stored.caption).toBe('A campus photo.')
    expect(await posts.countDocuments()).toBe(1)
    await submit(account.idToken).expect(409)
  }
})
