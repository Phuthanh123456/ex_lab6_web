import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

test('validates, registers, restores the session, signs out and signs in using the Auth Emulator', async ({ page }) => {
  const email = `student-${randomUUID()}@example.test`
  const password = 'Campus123!'
  await page.goto('/')
  const register = page.getByRole('button', { name: 'Create account', exact: true })
  await register.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Create account' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(register).toBeFocused()
  await page.keyboard.press('Enter')
  await dialog.getByRole('button', { name: 'Create account' }).click()
  await expect(dialog.getByLabel('Display name')).toBeFocused()
  await expect(dialog.getByText('Enter a valid email address.')).toBeVisible()
  await dialog.getByLabel('Display name').fill('Campus Student')
  await dialog.getByLabel('Email').fill(email)
  await dialog.getByLabel('Password', { exact: true }).fill(password)
  await dialog.getByLabel('Confirm password').fill(password)
  await dialog.getByLabel('Confirm password').press('Enter')
  await expect(page.getByText('Account created.', { exact: true })).toBeVisible()
  await expect(page.getByText('Signed in as Campus Student.')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Signed in as Campus Student.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByText('Signed out.', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Sign in' }).click()
  const login = page.getByRole('dialog', { name: 'Sign in' })
  await login.getByLabel('Email').fill(email)
  await login.getByLabel('Password').fill('Incorrect123!')
  await login.getByLabel('Password').press('Enter')
  await expect(login.getByRole('alert')).toHaveText('Email or password is incorrect.')
  await login.getByLabel('Password').fill(password)
  await login.getByLabel('Password').press('Enter')
  await expect(login).toBeHidden()
  await expect(page.getByText('Signed in as Campus Student.')).toBeVisible()
})
