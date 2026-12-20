import { expect, test } from '@playwright/test'

test('mounts without Firebase credentials', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Campus Identity Portal' })).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('Firebase configuration unavailable')
  await expect(page.getByRole('button', { name: 'Sign in' })).toHaveCount(0)
  expect(errors).toEqual([])
})
