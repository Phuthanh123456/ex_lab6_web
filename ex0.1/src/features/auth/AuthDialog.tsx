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
  const trigger = useRef<HTMLButtonElement>(null)
  const submitting = useRef(false)
  const id = useId()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [pending, setPending] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const isRegister = mode === 'register'
  const title = isRegister ? 'Create account' : 'Sign in'

  function open(nextMode: typeof mode, button: HTMLButtonElement) {
    trigger.current = button
    flushSync(() => {
      setMode(nextMode)
      setErrors({})
      setError('')
    })
    form.current?.reset()
    dialog.current?.showModal()
    form.current?.querySelector('input')?.focus()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    const currentForm = event.currentTarget
    const values = Object.fromEntries(new FormData(currentForm))
    const submission = isRegister
      ? { mode: 'register', result: registrationSchema.safeParse(values) } as const
      : { mode: 'login', result: loginSchema.safeParse(values) } as const
    const { result } = submission
    setError('')
    if (!result.success) {
      const issues: FieldErrors = result.error.flatten().fieldErrors
      flushSync(() => setErrors(issues))
      const invalidFields = new Set(result.error.issues.map((issue) => issue.path[0]))
      const firstInvalid = Array.from(currentForm.querySelectorAll('input'))
        .find((input) => invalidFields.has(input.name))
      firstInvalid?.focus()
      return
    }

    setErrors({})
    submitting.current = true
    setPending(true)
    let message = 'Signed in.'
    try {
      if (submission.mode === 'register' && submission.result.success) {
        message = await register(submission.result.data) ?? 'Account created.'
      } else {
        await login(result.data)
      }
      currentForm.reset()
      trigger.current = null
      dialog.current?.close()
      onSuccess(message)
    } catch (cause) {
      setError(authErrorMessage(cause, isRegister ? 'Could not create the account.' : 'Could not sign in.'))
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  function field(name: FieldName, label: string, type: string, autoComplete: string) {
    const inputId = `${id}-${name}`
    const fieldError = errors[name]?.[0]
    const hintId = isRegister && name === 'password' ? `${id}-password-hint` : undefined
    const describedBy = [hintId, fieldError ? `${inputId}-error` : undefined].filter(Boolean).join(' ')
    return (
      <div className="auth-field">
        <label htmlFor={inputId}>{label}</label>
        <input id={inputId} name={name} type={type} autoComplete={autoComplete}
          required readOnly={pending} aria-invalid={Boolean(fieldError)} aria-describedby={describedBy || undefined} />
        {hintId && <p className="field-hint" id={hintId}>Use at least 8 characters with a letter and a number.</p>}
        {fieldError && <p className="field-error" id={`${inputId}-error`}>{fieldError}</p>}
      </div>
    )
  }

  return (
    <>
      {canOpen && (
        <div className="account-actions">
          <button className="button button-primary" type="button" aria-haspopup="dialog"
            onClick={(event) => open('login', event.currentTarget)}>Sign in</button>
          <button className="button button-secondary" type="button" aria-haspopup="dialog"
            onClick={(event) => open('register', event.currentTarget)}>Create account</button>
        </div>
      )}
      <dialog className="auth-dialog" ref={dialog} aria-labelledby={`${id}-title`} onCancel={(event) => {
        if (submitting.current) event.preventDefault()
      }} onClose={() => {
        if (dialog.current?.open) return
        form.current?.reset()
        trigger.current?.focus()
        trigger.current = null
      }}>
        <div className="dialog-heading">
          <h2 id={`${id}-title`}>{title}</h2>
          <p>{isRegister ? 'Set up your Campus Connect account.' : 'Enter your Campus Connect credentials.'}</p>
        </div>
        <p className="visually-hidden" aria-live="polite" aria-atomic="true">
          {Object.keys(errors).length > 0 ? 'Review the fields marked with an error.' : ''}
        </p>
        <p className="visually-hidden" role="status">{pending ? 'Submitting your credentials.' : ''}</p>
        <form ref={form} noValidate onSubmit={submit} aria-busy={pending}>
          {isRegister && field('displayName', 'Display name', 'text', 'name')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Password', 'password', isRegister ? 'new-password' : 'current-password')}
          {isRegister && field('passwordConfirmation', 'Confirm password', 'password', 'new-password')}
          {error && <p className="feedback feedback-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-secondary" type="button" disabled={pending}
              onClick={() => dialog.current?.close()}>Cancel</button>
            <button className="button button-primary" type="submit" disabled={pending}>
              {pending ? 'Please wait…' : title}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
