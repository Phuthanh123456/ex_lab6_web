import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { CreateBucketCommand, DeleteBucketCommand, DeleteObjectCommand, HeadObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { expect, it } from 'vitest'
import { z } from 'zod'
import { connectStorage } from '../src/config/providers.js'
import { readSettings } from '../src/config/settings.js'
import { maxImageBytes } from '../src/media/images.js'
import { launch } from '../src/runtime.js'

const fixture = Uint8Array.from(await readFile(new URL('./fixtures/avatar.png', import.meta.url)))

async function mintLocalToken(host: string) {
  const response = await fetch(
    `http://${host}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=emulator-fixture`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `secure-media-${randomUUID()}@example.test`,
        password: randomUUID(),
        returnSecureToken: true,
      }),
    },
  )
  expect(response.status).toBe(200)
  return z.object({ idToken: z.string(), localId: z.string() }).parse(await response.json())
}

it('runs authenticated avatar ingestion, signed PUT and the author index on local services', async () => {
  const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? ''
  const endpoint = process.env.S3_ENDPOINT
  if (!/^(localhost|127\.0\.0\.1):\d+$/.test(authHost)
      || !endpoint || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(endpoint).hostname)
      || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    throw new Error('Local integration requires loopback Firebase and S3 services with local storage credentials.')
  }

  const account = await mintLocalToken(authHost)
  const mongo = await MongoMemoryServer.create({ binary: { version: '8.0.17' } })
  const bucket = `secure-media-fixture-${randomUUID()}`
  let storage: ReturnType<typeof connectStorage> | undefined
  let runtime: Awaited<ReturnType<typeof launch>> | undefined
  let createdBucket = false
  const objects = new Set<string>()

  try {
    const settings = readSettings({
      ...process.env,
      NODE_ENV: 'test',
      API_HOST: '127.0.0.1',
      PORT: '0',
      MONGODB_URI: mongo.getUri('secure_media_integration'),
      FIREBASE_AUTH_MODE: 'emulator',
      FIREBASE_PROJECT_ID: 'demo-secure-media',
      S3_BUCKET: bucket,
      S3_REGION: process.env.S3_REGION || 'us-east-1',
      S3_FORCE_PATH_STYLE: 'true',
      S3_PRESIGN_TTL_SECONDS: '120',
    })
    storage = connectStorage(settings.storage)
    await storage.send(new CreateBucketCommand({ Bucket: bucket }))
    createdBucket = true
    runtime = await launch(settings)
    const api = request(runtime.server)
    await api.get('/api/health').expect(200)
    const route = '/api/uploads/presign'
    const meta = { contentType: 'image/png', size: fixture.byteLength }
    await api.post(route).send(meta).expect(401)
    await api.post(route).set('Authorization', 'Bearer invalid').send(meta).expect(401)
    const auth = `Bearer ${account.idToken}`
    const avatarRoute = '/api/avatar'
    const file = Buffer.from(fixture)
    const avatarAuth = await api.post(avatarRoute)
      .attach('avatar', file, { filename: 'avatar.png', contentType: 'image/png' }).expect(401)
    const avatar = await api.post(avatarRoute).set('Authorization', auth)
      .attach('avatar', file, { filename: 'avatar.png', contentType: 'image/png' }).expect(201)
    const uploaded = z.object({
      objectKey: z.string().startsWith('avatars/'),
      contentType: z.literal('image/png'),
      size: z.number().int().positive(),
    }).parse(avatar.body)
    objects.add(uploaded.objectKey)
    expect(uploaded.objectKey).toContain(`avatars/${Buffer.from(account.localId).toString('base64url')}/`)
    const avatarHead = await storage.send(new HeadObjectCommand({ Bucket: bucket, Key: uploaded.objectKey }))
    expect(avatarHead).toMatchObject({ ContentType: uploaded.contentType, ContentLength: uploaded.size })
    const invalidAvatar = await api.post(avatarRoute).set('Authorization', auth)
      .attach('avatar', Buffer.from('Harmless text fixture'), { filename: 'avatar.png', contentType: 'image/png' })
      .expect(415)
    expect(invalidAvatar.body.code).toBe('INVALID_MAGIC_BYTES')
    const large = Buffer.alloc(maxImageBytes + 1)
    file.copy(large)
    const oversized = await api.post(avatarRoute).set('Authorization', auth)
      .attach('avatar', large, { filename: 'large.png', contentType: 'image/png' }).expect(413)
    expect(oversized.body.code).toBe('FILE_TOO_LARGE')
    expect((await storage.send(new ListObjectsV2Command({ Bucket: bucket }))).KeyCount).toBe(1)

    const result = await api.post(route).set('Authorization', auth).send(meta).expect(201)
    const signed = z.object({
      uploadUrl: z.url(),
      objectKey: z.string(),
      expiresIn: z.literal(120),
      headers: z.object({ 'Content-Type': z.literal('image/png') }),
    }).parse(result.body)
    const objectKey = signed.objectKey
    objects.add(objectKey)
    expect(objectKey).toContain(`posts/${Buffer.from(account.localId).toString('base64url')}/`)
    const url = new URL(signed.uploadUrl)
    expect(url.searchParams.get('X-Amz-SignedHeaders')?.split(';')).toContain('content-type')
    const upload = await fetch(url, {
      method: 'PUT',
      body: new Blob([fixture], { type: meta.contentType }),
      headers: signed.headers,
    })
    expect(upload.status).toBe(200)
    await upload.body?.cancel()
    const head = await storage.send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }))
    expect(head).toMatchObject({ ContentType: meta.contentType, ContentLength: fixture.byteLength })

    const { posts } = runtime
    expect(await posts.collection.indexes()).toContainEqual(expect.objectContaining({
      name: 'posts_by_author_recent', key: { authorUid: 1, createdAt: -1 },
    }))
    const mediaUrl = new URL(`/${bucket}/${objectKey}`, url).toString()
    await posts.create([
      { authorUid: account.localId, mediaUrl, caption: 'Older campus post', createdAt: new Date('2026-01-01') },
      { authorUid: account.localId, mediaUrl, caption: 'Newer campus post', createdAt: new Date('2026-01-02') },
      { authorUid: 'other-fixture', mediaUrl, caption: 'Other author', createdAt: new Date('2026-01-03') },
    ])
    const timeline = () => posts.find({ authorUid: account.localId })
      .sort({ createdAt: -1 }).hint('posts_by_author_recent').lean()
    expect((await timeline()).map(({ caption }) => caption)).toEqual(['Newer campus post', 'Older campus post'])
    const plan = JSON.stringify(await timeline().explain('queryPlanner'))
    expect(plan).toContain('"indexName":"posts_by_author_recent"')
    expect(plan).not.toContain('"stage":"SORT"')
    const evidencePath = process.env.AVATAR_EVIDENCE_PATH
    if (evidencePath) {
      const evidence = {
        runtime: 'Firebase Auth Emulator, MongoDB 8.0.17 and loopback S3-compatible storage',
        endpoint: 'POST /api/avatar',
        unauthenticated: { status: avatarAuth.status, body: avatarAuth.body },
        validAvatar: {
          status: avatar.status,
          body: { ...uploaded, objectKey: 'avatars/<redacted-uid>/<redacted-object>.png' },
          storage: { contentType: avatarHead.ContentType, bytes: avatarHead.ContentLength },
        },
        invalidImage: { status: invalidAvatar.status, body: invalidAvatar.body },
        oversized: { status: oversized.status, body: oversized.body },
        signing: {
          status: result.status,
          storagePutStatus: upload.status,
          expiresIn: signed.expiresIn,
          signedHeaders: url.searchParams.get('X-Amz-SignedHeaders'),
        },
      }
      await writeFile(evidencePath, JSON.stringify(evidence, null, 2) + '\n')
    }
  } finally {
    try {
      if (storage && createdBucket) {
        for (const key of objects) await storage.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
        await storage.send(new DeleteBucketCommand({ Bucket: bucket }))
      }
    } finally {
      storage?.destroy()
      try {
        await runtime?.close()
      } finally {
        await mongo.stop()
      }
    }
  }
}, 180_000)
