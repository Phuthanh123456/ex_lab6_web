import { createConnection } from 'mongoose'
import { afterAll, expect, it } from 'vitest'
import { readSettings } from '../src/config/settings.js'
import { postModel } from '../src/models/post.js'

const connection = createConnection()
const Post = postModel(connection)
afterAll(async () => { await connection.close() })

it('validates strict post metadata and enables both timestamps', async () => {
  const fields = { authorUid: 'campus-user', mediaUrl: 'https://media.example.test/campus.webp', caption: '  Campus library  ' }
  const valid = new Post(fields)
  await expect(valid.validate()).resolves.toBeUndefined()
  expect(valid.caption).toBe('Campus library')
  expect(Post.schema.options.timestamps).toBe(true)
  expect(Post.schema.path('createdAt').instance).toBe('Date')
  expect(Post.schema.path('updatedAt').instance).toBe('Date')
  expect(() => new Post({ ...fields, bytes: new Uint8Array(1) })).toThrow('strict mode')
  await expect(new Post({ ...fields, mediaUrl: 'file:///tmp/campus.webp' }).validate()).rejects.toThrow('mediaUrl')
  await expect(new Post({ ...fields, authorUid: '' }).validate()).rejects.toThrow('authorUid')
  await expect(new Post({ ...fields, caption: 'a'.repeat(501) }).validate()).rejects.toThrow('caption')
})

it('declares a compound index for filtering by author and sorting recent posts', () => {
  expect(Post.schema.indexes()).toContainEqual(
    [{ authorUid: 1, createdAt: -1 }, expect.objectContaining({ name: 'posts_by_author_recent' })],
  )
})

it('bounds expiry and guards Firebase live mode against an emulator host', () => {
  const env = {
    MONGODB_URI: 'mongodb://127.0.0.1:27017/secure_media',
    FIREBASE_PROJECT_ID: 'demo-secure-media',
    S3_BUCKET: 'test-secure-media',
    S3_REGION: 'us-east-1',
  }
  expect(readSettings(env).storage.ttlSeconds).toBe(120)
  expect(() => readSettings({ ...env, S3_PRESIGN_TTL_SECONDS: '301' })).toThrow('S3_PRESIGN_TTL_SECONDS')
  const emulator = { ...env, FIREBASE_AUTH_MODE: 'emulator', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9299' }
  expect(readSettings(emulator).auth.mode).toBe('emulator')
  expect(() => readSettings({ ...emulator, NODE_ENV: 'production' })).toThrow('FIREBASE_AUTH_EMULATOR_HOST')
  expect(() => readSettings({ ...emulator, FIREBASE_AUTH_MODE: 'live' })).toThrow('FIREBASE_AUTH_EMULATOR_HOST')
})
