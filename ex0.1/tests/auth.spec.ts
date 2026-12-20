import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const screenshots = process.env.CAPTURE_SCREENSHOTS === 'true'
const password = 'Campus123!'

async function capture(page: Page, name: string) {
  if (screenshots) await page.screenshot({ path: `docs/screenshots/${name}.png`, fullPage: true })
}

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('keyboard opens and dismisses both dialogs, and the portal fits desktop and mobile', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const signIn = page.getByRole('button', { name: 'Sign in', exact: true })
  await expect(signIn).toBeVisible()
  await expectNoOverflow(page)
  await capture(page, 'main-interface')
  await page.keyboard.press('Tab')
  await expect(signIn).toBeFocused()
  await page.keyboard.press('Enter')
  const login = page.getByRole('dialog', { name: 'Sign in' })
  await expect(login.getByLabel('Email')).toBeFocused()
  await capture(page, 'login-modal')
  await page.keyboard.press('Tab')
  await expect(login.getByLabel('Password')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(login.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(login.getByRole('button', { name: 'Sign in' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(login.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(login).toBeHidden()
  await expect(signIn).toBeFocused()

  await page.keyboard.press('Tab')
  const create = page.getByRole('button', { name: 'Create account', exact: true })
  await expect(create).toBeFocused()
  await page.keyboard.press('Enter')
  const registration = page.getByRole('dialog', { name: 'Create account' })
  await expect(registration.getByLabel('Display name')).toBeFocused()
  await capture(page, 'registration-modal')
  await page.keyboard.press('Escape')
  await expect(registration).toBeHidden()
  await expect(create).toBeFocused()
  await page.setViewportSize({ width: 768, height: 1024 })
  await expectNoOverflow(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await expectNoOverflow(page)
  await capture(page, 'main-mobile')
  await create.click()
  await expect(registration.getByRole('button', { name: 'Create account' })).toBeInViewport()
  await expectNoOverflow(page)
  await capture(page, 'registration-mobile')
  await registration.getByRole('button', { name: 'Cancel' }).click()
  await expect(create).toBeFocused()
  expect(errors).toEqual([])
})

test('shows invalid email, password and confirmation inline before any Auth request', async ({ page }) => {
  const authRequests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).port === '9099') authRequests.push(request.url())
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Create account' }).click()
  const dialog = page.getByRole('dialog', { name: 'Create account' })
  await dialog.getByLabel('Display name').fill('Campus Student')
  const email = dialog.getByLabel('Email')
  await email.fill('student@')
  const weakPassword = dialog.getByLabel('Password', { exact: true })
  await weakPassword.fill('abc')
  const confirmation = dialog.getByLabel('Confirm password')
  await confirmation.fill('different')
  await confirmation.press('Enter')
  await expect(email).toBeFocused()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription('Enter a valid email address.')
  await expect(weakPassword).toHaveAccessibleDescription(/Use at least 8 characters/)
  await expect(confirmation).toHaveAccessibleDescription('Passwords must match.')
  await expect(dialog.getByText('Passwords must match.')).toBeVisible()
  await capture(page, 'validation-errors')
  expect(authRequests).toEqual([])
})

test('registers, restores the session, signs out and signs in through the Auth Emulator', async ({ page }) => {
  const email = screenshots ? 'student@example.test' : `student-${randomUUID()}@example.test`
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Create account' }).click()
  const registration = page.getByRole('dialog', { name: 'Create account' })
  await registration.getByLabel('Display name').fill('Campus Student')
  await registration.getByLabel('Email').fill(email)
  await registration.getByLabel('Password', { exact: true }).fill(password)
  await registration.getByLabel('Confirm password').fill(password)
  await registration.getByLabel('Confirm password').press('Enter')
  await expect(page.getByText('Account created.', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeFocused()
  await expect(page.getByText(email, { exact: true })).toBeVisible()
  await capture(page, 'authenticated-profile')

  await page.reload()
  await expect(page.getByText('Signed in as Campus Student.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign in' }).click()
  const login = page.getByRole('dialog', { name: 'Sign in' })
  await login.getByLabel('Email').fill(email)
  await login.getByLabel('Password').fill('Incorrect123!')
  await login.getByLabel('Password').press('Enter')
  await expect(login.getByRole('alert')).toHaveText('Email or password is incorrect.')
  await expect(login.getByRole('button', { name: 'Sign in' })).toBeEnabled()

  let releaseRequest!: () => void
  const holdRequest = new Promise<void>((resolve) => { releaseRequest = resolve })
  let signInRequests = 0
  await page.route('**/accounts:signInWithPassword?*', async (route) => {
    signInRequests++
    await holdRequest
    await route.continue()
  })
  await login.getByLabel('Password').fill(password)
  try {
    await login.getByLabel('Password').press('Enter')
    await expect(login.getByRole('button', { name: 'Please wait…' })).toBeDisabled()
    await login.locator('form').evaluate((form) => {
      form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))
    })
  } finally {
    releaseRequest()
  }
  await expect(login).toBeHidden()
  await expect(page.getByText('Signed in as Campus Student.')).toBeVisible()
  expect(signInRequests).toBe(1)
})
