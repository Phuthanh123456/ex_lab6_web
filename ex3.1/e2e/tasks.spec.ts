import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('creates an active task and updates the total', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Engineering Quality Dashboard' })).toBeVisible()
  const list = page.getByRole('list', { name: 'Tasks' })
  await expect(list.getByRole('listitem')).toHaveCount(3)
  if (process.env.CAPTURE_E2E) await page.screenshot({ path: 'docs/dashboard.png' })

  await page.getByRole('textbox', { name: 'Task title' }).fill('Verify the production bundle')
  await page.getByRole('button', { name: 'Add task' }).click()

  const task = list.getByRole('checkbox', { name: 'Verify the production bundle' })
  await expect(task).toBeVisible()
  await expect(task).not.toBeChecked()
  await expect(list.getByRole('listitem')).toHaveCount(4)
  await expect(page.getByRole('status')).toHaveText('Task added: Verify the production bundle.')
})

test('completes a task and filters to completed work', async ({ page }) => {
  const completed = page.getByRole('checkbox', { name: 'Review the acceptance criteria' })
  await completed.check()
  await expect(completed).toBeChecked()
  await expect(page.getByRole('progressbar', { name: 'Completion' })).toHaveAttribute('value', '67')

  await page.getByRole('radio', { name: 'Completed', exact: true }).check()

  await expect(completed).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Add unit tests for task operations' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Check the dashboard with a keyboard' })).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')).toHaveCount(2)
  if (process.env.CAPTURE_E2E) await page.screenshot({ path: 'docs/completed-filter.png' })
})

test('deletes the selected task and shows the empty completed filter', async ({ page }) => {
  await page.getByRole('radio', { name: 'Completed', exact: true }).check()
  await page.getByRole('button', { name: 'Delete Add unit tests for task operations' }).click()

  await expect(page.getByText('Completed tasks will appear here.')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Completion' })).toHaveAttribute('value', '0')
  await page.getByRole('radio', { name: 'All tasks', exact: true }).check()
  await expect(page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')).toHaveCount(2)
})

test('rejects a blank title without creating a task', async ({ page }) => {
  const title = page.getByRole('textbox', { name: 'Task title' })
  await title.fill('   ')
  await page.getByRole('button', { name: 'Add task' }).click()

  await expect(title).toHaveAttribute('aria-invalid', 'true')
  await expect(title).toHaveAccessibleDescription('Enter a task title.')
  await expect(title).toBeFocused()
  await expect(page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')).toHaveCount(3)
})

test('supports keyboard creation, filtering, completion and removal', async ({ page }) => {
  const title = page.getByRole('textbox', { name: 'Task title' })
  await page.keyboard.press('Tab')
  await expect(title).toBeFocused()
  await page.keyboard.type('Keyboard verification')
  await page.keyboard.press('Enter')
  const task = page.getByRole('checkbox', { name: 'Keyboard verification' })
  await expect(task).toBeVisible()

  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Add task' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('radio', { name: 'All tasks' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Active', exact: true })).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(task).toBeFocused()
  await page.keyboard.press('Space')
  await expect(task).toHaveCount(0)
  await expect(title).toBeFocused()

  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Completed', exact: true })).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(task).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Delete Keyboard verification' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(task).toHaveCount(0)
  await expect(title).toBeFocused()
})
