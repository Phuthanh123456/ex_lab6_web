import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5+jv0AAAAASUVORK5CYII=',
  'base64',
)

async function capture(page: Page, name: string) {
  if (process.env.CAPTURE_SCREENSHOTS === 'true') {
    await page.screenshot({ path: `docs/screenshots/${name}.png`, fullPage: true })
  }
}

test('renders the seed posts, keyboard actions and responsive layout', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('/')
  const library = page.getByRole('article', { name: 'Post by Library Study Group' })
  await expect(library).toContainText('Study session at the library')
  await expect(library.locator('time')).toHaveAttribute('datetime', '2026-12-18T10:00:00.000Z')
  const photo = library.getByRole('img', { name: /group study table/ })
  await expect.poll(() => photo.evaluate((element) => element instanceof HTMLImageElement && element.naturalWidth)).toBeGreaterThan(0)
  await capture(page, 'campus-feed')
  const save = library.getByRole('button', { name: 'Save' })
  await save.focus()
  await page.keyboard.press('Space')
  await expect(save).toHaveAttribute('aria-pressed', 'true')
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await capture(page, 'campus-feed-mobile')
  expect(errors).toEqual([])
})

test('publishes native multipart with a preview and preserves card state by ID', async ({ page }) => {
  await page.goto('/')
  const library = page.getByRole('article', { name: 'Post by Library Study Group' })
  await library.getByRole('button', { name: 'Like' }).click()
  await library.getByRole('button', { name: 'Save' }).click()
  await page.getByLabel('Caption').fill('  Open study session in the library courtyard.  ')
  await page.getByLabel('Attachment').setInputFiles({ name: 'study.png', mimeType: 'image/png', buffer: tinyPng })
  await expect(page.getByRole('img', { name: 'Attachment preview' })).toHaveAttribute('src', /^blob:/)
  const responsePromise = page.waitForResponse((response) => response.url().endsWith('/api/posts') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Publish post' }).click()
  const response = await responsePromise
  const request = response.request()
  expect(response.status()).toBe(201)
  expect(request.headers()['content-type']).toMatch(/^multipart\/form-data; boundary=.+/)
  const first = page.getByRole('article').first()
  await expect(first).toHaveAccessibleName('Post by Demo Student')
  await expect(first).toContainText('Open study session in the library courtyard.')
  const postedImage = first.getByRole('img')
  await postedImage.scrollIntoViewIfNeeded()
  await expect.poll(() => postedImage.evaluate((element) => element instanceof HTMLImageElement && element.naturalWidth)).toBeGreaterThan(0)
  const mediaUrl = await postedImage.getAttribute('src')
  expect(mediaUrl).toMatch(/^\/api\/media\//)
  const mediaResponse = await page.request.get(mediaUrl ?? '')
  expect(mediaResponse.headers()['content-type']).toBe('image/png')
  expect(await mediaResponse.body()).toEqual(tinyPng)
  await expect(first.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'false')
  await expect(library.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true')
  await expect(library.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Caption')).toHaveValue('')
  await expect(page.getByText('Your post was published.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('article').first()).toContainText('Open study session in the library courtyard.')
})

test('shows inline validation and rejects invalid attachments before sending', async ({ page }) => {
  let posts = 0
  page.on('request', (request) => {
    if (request.url().endsWith('/api/posts') && request.method() === 'POST') posts++
  })
  await page.goto('/')
  const publish = page.getByRole('button', { name: 'Publish post' })
  await publish.click()
  await expect(page.getByLabel('Caption')).toBeFocused()
  await expect(page.getByRole('alert')).toContainText('Write a caption')
  await page.getByLabel('Caption').fill('Book club update')
  await page.getByLabel('Attachment').setInputFiles({
    name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('notes'),
  })
  await publish.click()
  await expect(page.getByRole('alert')).toContainText('Choose a non-empty JPEG, PNG or WebP')
  await expect(page.getByRole('button', { name: 'Add photo' })).toBeFocused()
  await expect(page.getByRole('img', { name: 'Attachment preview' })).toHaveCount(0)
  expect(posts).toBe(0)
})

test('keeps the draft on server failure and sends a text-only retry', async ({ page }) => {
  await page.route('**/api/posts', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 503, json: { message: 'Demo is temporarily unavailable.' } })
      return
    }
    await route.continue()
  })
  await page.goto('/')
  await page.getByLabel('Caption').fill('Draft for the campus reading group.')
  await page.getByRole('button', { name: 'Publish post' }).click()
  await expect(page.getByRole('alert')).toHaveText('Demo is temporarily unavailable.')
  await expect(page.getByLabel('Caption')).toHaveValue('Draft for the campus reading group.')
  await page.unroute('**/api/posts')
  const responsePromise = page.waitForResponse((response) => response.url().endsWith('/api/posts') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Publish post' }).click()
  const response = await responsePromise
  expect(response.status()).toBe(201)
  expect(response.request().postData()).not.toContain('name="attachment"')
  await expect(page.getByRole('article').first()).toContainText('Draft for the campus reading group.')
})

test('shows loading, feed error and a successful retry to the empty state', async ({ page }) => {
  let retrying = false
  let release!: () => void
  const initialLoad = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/api/posts', async (route) => {
    if (retrying) {
      await route.fulfill({ json: [] })
      return
    }
    await initialLoad
    await route.fulfill({ status: 502, json: { message: 'Try loading the feed again.' } })
  })
  await page.goto('/')
  try {
    await expect(page.getByText('Loading campus posts…')).toBeVisible()
  } finally {
    release()
  }
  await expect(page.getByRole('alert')).toContainText('Couldn’t load the feed')
  retrying = true
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('No posts yet')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publish post' })).toBeEnabled()
})

test('the local API rejects an attachment whose bytes do not match its declared type', async ({ request }) => {
  const response = await request.post('/api/posts', { multipart: {
    caption: 'Invalid demo attachment',
    attachment: { name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from('text only') },
  } })
  expect(response.status()).toBe(400)
  expect(await response.json()).toEqual({ message: 'Choose a valid JPEG, PNG or WebP image up to 5 MiB.' })
})
