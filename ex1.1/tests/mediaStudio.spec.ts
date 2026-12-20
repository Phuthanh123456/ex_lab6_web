import { randomUUID } from 'node:crypto'
import { stat, writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { BrowserContext, Page, Request } from '@playwright/test'
import { CreateBucketCommand, DeleteBucketCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'
import type { S3Client } from '@aws-sdk/client-s3'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { createConnection } from 'mongoose'
import { readConfig } from '../server/src/config/env.js'
import { createStorageClient } from '../server/src/config/storage.js'
import { startServer } from '../server/src/startServer.js'
import { createPostModel } from '../server/src/models/post.js'
import { assertLocalStorage } from '../server/scripts/localStorage.js'
import { createLocalAccount } from '../server/tests/localAuth.js'

const photo = 'tests/fixtures/campus-courtyard.webp'
const capture = process.env.CAPTURE_SCREENSHOTS === 'true'
const browserOrigin = 'http://127.0.0.1:4312'
let mongo: MongoMemoryServer | undefined
let api: Awaited<ReturnType<typeof startServer>> | undefined
let storage: S3Client | undefined
let bucket: string | undefined
let dbUri: string
let storageOrigin: string
let account: Awaited<ReturnType<typeof createLocalAccount>>

test.beforeAll(async () => {
  test.setTimeout(180_000)
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? ''
  account = await createLocalAccount(host)
  mongo = await MongoMemoryServer.create({ binary: { version: '8.0.17' } })
  dbUri = mongo.getUri('campus_media_browser')
  const config = readConfig({
    ...process.env,
    NODE_ENV: 'test',
    PORT: '4315',
    API_HOST: '127.0.0.1',
    MONGODB_URI: dbUri,
    FIREBASE_AUTH_MODE: 'emulator',
    FIREBASE_PROJECT_ID: 'demo-campus-media',
    FIREBASE_AUTH_EMULATOR_HOST: host,
    S3_BUCKET: `studio-browser-${randomUUID()}`,
    S3_FORCE_PATH_STYLE: 'true',
  })
  assertLocalStorage(config)
  storageOrigin = new URL(config.S3_ENDPOINT ?? '').origin
  storage = createStorageClient(config)
  await storage.send(new CreateBucketCommand({ Bucket: config.S3_BUCKET }))
  bucket = config.S3_BUCKET
  api = await startServer(config)
})

test.afterAll(async () => {
  try {
    if (storage && bucket) {
      const { Contents } = await storage.send(new ListObjectsV2Command({ Bucket: bucket }))
      for (const object of Contents ?? []) {
        await storage.send(new DeleteObjectCommand({ Bucket: bucket, Key: object.Key }))
      }
      await storage.send(new DeleteBucketCommand({ Bucket: bucket }))
    }
  } finally {
    storage?.destroy()
    try {
      await api?.close()
    } finally {
      await mongo?.stop()
    }
  }
})

async function screenshot(page: Page, name: string) {
  if (capture) await page.screenshot({ path: `docs/screenshots/${name}.jpg`, fullPage: true, quality: 85 })
}

async function signIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Email address').fill(account.email)
  await page.getByLabel('Password').fill(account.password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'New media post' })).toBeVisible()
}

async function postCount() {
  const connection = await createConnection(dbUri).asPromise()
  try {
    return await createPostModel(connection).countDocuments()
  } finally {
    await connection.close()
  }
}

function classify(method: string, url: string) {
  const { origin, pathname } = new URL(url)
  if (method === 'POST' && origin === browserOrigin && pathname === '/api/uploads/presign') return 'Presign'
  if (method === 'PUT' && origin === storageOrigin && pathname.includes('/uploads/')) return 'Binary upload'
  if (method === 'POST' && origin === browserOrigin && pathname === '/api/posts') return 'Metadata'
}

interface NetworkRow {
  step: string
  method: string
  target: string
  status?: number
  type?: string
  bearer?: boolean
}

async function recordEvidence(context: BrowserContext, rows: NetworkRow[]) {
  if (!capture) return
  await writeFile('docs/network-evidence.json', JSON.stringify(rows, null, 2) + '\n')
  const evidence = await context.newPage()
  try {
    await evidence.setViewportSize({ width: 1280, height: 420 })
    await evidence.setContent(`<!doctype html><html lang="en"><meta charset="utf-8">
      <style>
        body{margin:0;padding:36px;background:#f3f6f7;color:#14283c;font:16px system-ui}
        h1{margin:0 0 5px;font-size:30px}p{margin:0 0 24px;color:#476373}
        table{width:100%;border-collapse:collapse;background:white;border:1px solid #cddcde}
        th,td{padding:14px;text-align:left;border-bottom:1px solid #dce6e8}
        thead{background:#0e574e;color:white}td:nth-child(4){color:#075c50;font-weight:bold}
      </style>
      <h1>Campus Media Studio · Network evidence</h1>
      <p>Chromium DevTools Protocol Network events · Local integration · Token and signed query omitted</p>
      <table><thead><tr><th>Step</th><th>Method</th><th>Target</th><th>HTTP</th><th>Content type</th><th>Firebase Bearer</th></tr></thead>
      <tbody></tbody></table></html>`)
    await evidence.locator('tbody').evaluate((body, entries) => {
      for (const item of entries) {
        const row = body.appendChild(document.createElement('tr'))
        for (const value of [item.step, item.method, item.target, item.status, item.type, item.bearer ? 'Present' : 'Absent']) {
          row.insertCell().textContent = String(value ?? '')
        }
      }
    }, rows)
    await evidence.screenshot({ path: 'docs/screenshots/network-evidence.jpg', quality: 88 })
  } finally {
    await evidence.close()
  }
}

test('signs in, sends JSON / binary / JSON, publishes one post and signs out', async ({ page, context }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const capturedRequests = new Map<string, Request>()
  page.on('request', (item) => {
    const step = classify(item.method(), item.url())
    if (step) capturedRequests.set(step, item)
  })
  const network = await context.newCDPSession(page)
  await network.send('Network.enable')
  const traffic = new Map<string, NetworkRow>()
  network.on('Network.requestWillBeSent', (entry) => {
    const step = classify(entry.request.method, entry.request.url)
    if (!step) return
    const { origin, pathname } = new URL(entry.request.url)
    traffic.set(entry.requestId, { step, method: entry.request.method,
      target: step === 'Binary upload' ? `${origin}/<bucket>/uploads/<object>` : origin + pathname })
  })
  network.on('Network.responseReceived', ({ requestId, response }) => {
    const item = traffic.get(requestId)
    if (item) item.status = response.status
  })

  await signIn(page)
  await screenshot(page, 'media-studio')
  await page.getByLabel('Media file').setInputFiles(photo)
  await expect(page.getByRole('img', { name: 'Selected image preview' })).toBeVisible()
  await expect(page.getByText('campus-courtyard.webp')).toBeVisible()
  await page.getByLabel('Caption').fill('Afternoon walk through the campus courtyard.')
  await screenshot(page, 'file-preview')

  let release!: () => void
  const hold = new Promise<void>((resolve) => { release = resolve })
  await page.route(`${storageOrigin}/**`, async (route) => {
    if (route.request().method() === 'PUT') await hold
    await route.continue()
  })
  try {
    await page.getByRole('button', { name: 'Publish post' }).click()
    await expect(page.getByText('Uploading bytes directly to storage…')).toBeVisible()
    await screenshot(page, 'upload-status')
  } finally {
    release()
  }
  await expect(page.getByText('Post published.')).toBeVisible()
  const published = page.getByRole('img', { name: 'Published media' })
  await expect.poll(() => published.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByText('Afternoon walk through the campus courtyard.', { exact: true })).toBeVisible()
  await screenshot(page, 'post-published')

  const rows = [...traffic.values()]
  expect(rows.map(({ step, status }) => [step, status])).toEqual([
    ['Presign', 201], ['Binary upload', 200], ['Metadata', 201],
  ])
  for (const item of rows) {
    const headers = await capturedRequests.get(item.step)?.allHeaders()
    item.type = headers?.['content-type']
    item.bearer = Boolean(headers?.authorization?.startsWith('Bearer '))
  }
  expect(rows.map(({ type, bearer }) => [type, bearer])).toEqual([
    ['application/json', true], ['image/webp', false], ['application/json', true],
  ])
  expect(capturedRequests.get('Presign')?.postDataJSON()).toEqual({ mimeType: 'image/webp', size: (await stat(photo)).size })
  expect(capturedRequests.get('Metadata')?.postDataJSON()).toEqual({
    uploadId: expect.stringMatching(/^[a-f0-9]{24}$/),
    caption: 'Afternoon walk through the campus courtyard.',
  })
  expect(await postCount()).toBe(1)
  await recordEvidence(context, rows)

  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await screenshot(page, 'mobile')
  await page.getByRole('button', { name: 'Sign out' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Sign in to publish' })).toBeVisible()
  expect(errors).toEqual([])
  await network.detach()
})

test('failed binary PUT does not submit metadata or save a post', async ({ page }) => {
  const before = await postCount()
  let metadataRequests = 0
  page.on('request', (item) => {
    if (classify(item.method(), item.url()) === 'Metadata') metadataRequests++
  })
  await signIn(page)
  await page.getByLabel('Media file').setInputFiles({
    name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('Campus notes'),
  })
  await expect(page.getByRole('alert')).toHaveText('Choose a JPEG, PNG or WebP image.')
  await expect(page.getByRole('button', { name: 'Publish post' })).toBeDisabled()
  await page.getByLabel('Media file').setInputFiles(photo)
  await page.getByLabel('Caption').fill('This draft should stay unpublished.')
  await page.route(`${storageOrigin}/**`, async (route) => {
    if (route.request().method() === 'PUT') {
      await route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': browserOrigin } })
      return
    }
    await route.continue()
  })
  await page.getByRole('button', { name: 'Publish post' }).click()
  await expect(page.getByRole('alert')).toHaveText('Storage rejected the upload (HTTP 503).')
  await expect(page.getByLabel('Caption')).toHaveValue('This draft should stay unpublished.')
  await expect(page.getByRole('img', { name: 'Published media' })).toHaveCount(0)
  expect(metadataRequests).toBe(0)
  expect(await postCount()).toBe(before)
})
