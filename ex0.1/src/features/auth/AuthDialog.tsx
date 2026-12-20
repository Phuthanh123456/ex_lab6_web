import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { loginSchema, registrationSchema } from './authSchemas'
import { authErrorMessage } from './authService'
import type { RegistrationPayload } from './authTypes'
import { useAuth } from './useAuth'

type FieldName = keyof RegistrationPayload
type FieldErrors = Partial<Record<FieldName, string[]>>

export function AuthDialog({ canOpen, onSuccess }: {
  canOpen: boolean
  onSuccess: (message: string) => void
}) {
  const { login, register } = useAuth()
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const id = useId()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [pending, setPending] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const isRegister = mode === 'register'
  const title = isRegister ? 'Create account' : 'Sign in'

  function open(nextMode: typeof mode) {
    flushSync(() => {
      setMode(nextMode)
      setErrors({})
      setError('')
    })
    form.current?.reset()
    dialog.current?.showModal()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const currentForm = event.currentTarget
    const values = Object.fromEntries(new FormData(currentForm))
    const submission = isRegister
      ? { mode: 'register', result: registrationSchema.safeParse(values) } as const
      : { mode: 'login', result: loginSchema.safeParse(values) } as const
    const { result } = submission
    setError('')
    if (!result.success) {
      const issues: FieldErrors = result.error.flatten().fieldErrors
      setErrors(issues)
      const invalidFields = new Set(result.error.issues.map((issue) => issue.path[0]))
      const firstInvalid = Array.from(currentForm.querySelectorAll('input'))
        .find((input) => invalidFields.has(input.name))
      firstInvalid?.focus()
      return
    }

    setErrors({})
    setPending(true)
    let message = 'Signed in.'
    try {
      if (submission.mode === 'register' && submission.result.success) {
        message = await register(submission.result.data) ?? 'Account created.'
      } else {
        await login(result.data)
      }
      currentForm.reset()
      dialog.current?.close()
      onSuccess(message)
    } catch (cause) {
      setError(authErrorMessage(cause, isRegister ? 'Could not create the account.' : 'Could not sign in.'))
    } finally {
      setPending(false)
    }
  }

  function field(name: FieldName, label: string, type: string, autoComplete: string) {
    const inputId = `${id}-${name}`
    const fieldError = errors[name]?.[0]
    const hintId = isRegister && name === 'password' ? `${id}-password-hint` : undefined
    const describedBy = [hintId, fieldError ? `${inputId}-error` : undefined].filter(Boolean).join(' ')
    return (
      <div>
        <label htmlFor={inputId}>{label}</label>{' '}
        <input id={inputId} name={name} type={type} autoComplete={autoComplete}
          required aria-invalid={Boolean(fieldError)} aria-describedby={describedBy || undefined} />
        {hintId && <p id={hintId}>Use at least 8 characters with a letter and a number.</p>}
        {fieldError && <p id={`${inputId}-error`} role="alert">{fieldError}</p>}
      </div>
    )
  }

  return (
    <>
      {canOpen && (
        <>
          <button type="button" onClick={() => open('login')}>Sign in</button>{' '}
          <button type="button" onClick={() => open('register')}>Create account</button>
        </>
      )}
      <dialog ref={dialog} aria-labelledby={`${id}-title`} onCancel={(event) => {
        if (pending) event.preventDefault()
      }} onClose={() => form.current?.reset()}>
        <h2 id={`${id}-title`}>{title}</h2>
        <form ref={form} noValidate onSubmit={submit} aria-busy={pending}>
          {isRegister && field('displayName', 'Display name', 'text', 'name')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Password', 'password', isRegister ? 'new-password' : 'current-password')}
          {isRegister && field('passwordConfirmation', 'Confirm password', 'password', 'new-password')}
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={pending}>{pending ? 'Please wait…' : title}</button>{' '}
          <button type="button" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</button>
        </form>
      </dialog>
    </>
  )
}
