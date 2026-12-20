import { createConnection } from 'mongoose'
import { expect, it } from 'vitest'
import { readConfig } from '../src/config/env.js'
import { createPostModel } from '../src/models/post.js'
import { createUploadGrantModel } from '../src/models/uploadGrant.js'

const baseEnv = {
  MONGODB_URI: 'mongodb://127.0.0.1:27081/campus_media',
  FIREBASE_PROJECT_ID: 'demo-campus-media',
  S3_BUCKET: 'studio-fixture',
  S3_REGION: 'us-east-1',
}

it('limits presign lifetime and rejects unsafe emulator configuration', () => {
  expect(readConfig(baseEnv).S3_PRESIGN_TTL_SECONDS).toBe(120)
  expect(readConfig({ ...baseEnv, S3_ENDPOINT: 'http://127.0.0.1:9200' }).S3_ENDPOINT)
    .toBe('http://127.0.0.1:9200')
  expect(() => readConfig({ ...baseEnv, S3_PRESIGN_TTL_SECONDS: '301' })).toThrow('S3_PRESIGN_TTL_SECONDS')
  const emulator = {
    ...baseEnv,
    FIREBASE_AUTH_MODE: 'emulator',
    FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9199',
  }
  expect(readConfig(emulator).FIREBASE_AUTH_MODE).toBe('emulator')
  expect(() => readConfig({ ...emulator, NODE_ENV: 'production' })).toThrow('FIREBASE_AUTH_EMULATOR_HOST')
  expect(() => readConfig({ ...emulator, FIREBASE_AUTH_MODE: 'live' })).toThrow('FIREBASE_AUTH_EMULATOR_HOST')
})

it('defines metadata-only schemas and a grant expiration index', async () => {
  const connection = createConnection()
  try {
    const grants = createUploadGrantModel(connection)
    const posts = createPostModel(connection)
    expect(grants.schema.indexes()).toContainEqual([{ expiresAt: 1 }, expect.objectContaining({ expireAfterSeconds: 0 })])
    expect(grants.schema.path('objectKey').options.immutable).toBe(true)
    expect(posts.schema.path('mediaKey').options.immutable).toBe(true)
    expect(() => new posts({ media: Buffer.from('unexpected bytes') })).toThrow('strict mode')
    expect(() => new grants({ body: Buffer.from('unexpected bytes') })).toThrow('strict mode')
  } finally {
    await connection.close()
  }
})
