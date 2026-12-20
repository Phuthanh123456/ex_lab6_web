import { expect, test } from '@playwright/test'

test('renders all competencies, source references, roadmap and analysis downloads', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.setViewportSize({ width: 1440, height: 1120 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Developer Skills Portfolio' })).toBeVisible()
  await expect(page.getByText('Thái Nguyễn Thanh Phú', { exact: true })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(6)
  const typing = page.getByRole('article', { name: 'Strict Typing & Runtime Schemas' })
  await expect(typing.getByText('ex0.1/src/features/auth/authSchemas.ts', { exact: true })).toBeVisible()
  await expect(typing.getByText('Implemented', { exact: true })).toBeVisible()
  const roadmap = page.getByRole('region', { name: 'Lộ trình học tập' })
  await expect(roadmap.getByRole('listitem')).toHaveCount(4)
  const downloads = page.getByRole('region', { name: 'Tài liệu phân tích' }).getByRole('link')
  await expect(downloads).toHaveCount(3)
  for (const link of await downloads.all()) {
    const href = await link.getAttribute('href')
    expect(href).toBeTruthy()
    const response = await page.request.get(new URL(href ?? '', page.url()).href)
    expect(response.ok()).toBe(true)
    expect(await response.text()).toMatch(/^# /)
  }
  if (process.env.CAPTURE_E2E === '1') {
    await page.screenshot({ path: 'docs/screenshots/portfolio-desktop.png' })
    await roadmap.screenshot({ path: 'docs/screenshots/portfolio-roadmap.png' })
  }
  expect(errors).toEqual([])
})

test('filters with the keyboard, renders scoped evidence and recovers from no matches', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1120 })
  await page.goto('/')
  const all = page.getByRole('radio', { name: 'Tất cả', exact: true })
  await all.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Verified', exact: true })).toBeChecked()
  await expect(page.getByRole('article')).toHaveCount(6)
  const cards = page.getByRole('article')
  await expect(cards.getByText('Implemented', { exact: true })).toHaveCount(0)
  await expect(cards.getByText('Verified', { exact: true })).toHaveCount(6)

  const search = page.getByRole('searchbox', { name: 'Tìm kỹ năng hoặc Exercise' })
  await search.fill('Pusher live')
  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(page.getByText('Không tìm thấy bằng chứng phù hợp.')).toBeVisible()
  const reset = page.getByRole('button', { name: 'Xóa bộ lọc' })
  await reset.focus()
  await page.keyboard.press('Enter')
  await expect(search).toBeFocused()
  await expect(all).toBeChecked()

  await page.getByText('Not verified', { exact: true }).first().click()
  await expect(page.getByRole('radio', { name: 'Not verified', exact: true })).toBeChecked()
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByText('Pusher live', { exact: true })).toBeVisible()
  await expect(page.getByText('GitHub Actions trên repository đích', { exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Hiển thị 3/6 nhóm kỹ năng')
  if (process.env.CAPTURE_E2E === '1') {
    await page.screenshot({ path: 'docs/screenshots/portfolio-filter.png', fullPage: true })
  }
})

test('keeps filtering and roadmap usable on a 390px touch viewport', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    await page.goto('/')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    if (process.env.CAPTURE_E2E === '1') {
      await page.screenshot({ path: 'docs/screenshots/portfolio-mobile.png' })
    }
    await page.getByText('Planned', { exact: true }).first().tap()
    await expect(page.getByRole('radio', { name: 'Planned', exact: true })).toBeChecked()
    await expect(page.getByRole('article')).toHaveCount(3)
    await page.getByRole('navigation').getByRole('link', { name: 'Lộ trình' }).tap()
    await expect(page.getByRole('heading', { name: 'Lộ trình học tập' })).toBeInViewport()
  } finally {
    await page.close()
  }
})
