import { expect, test } from '@playwright/test'

test('adds, completes and filters a task in the mobile layout', async ({ page }) => {
  await page.goto('/')
  const title = page.getByRole('textbox', { name: 'Task title' })
  const add = page.getByRole('button', { name: 'Add task' })
  await title.fill('Review mobile verification')
  await add.tap()

  const task = page.getByRole('checkbox', { name: 'Review mobile verification' })
  await expect(task).toBeVisible()
  await task.tap()
  await expect(task).toBeChecked()
  await page.getByRole('radio', { name: 'Completed', exact: true }).tap()
  await expect(task).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Review the acceptance criteria' })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  )
})
