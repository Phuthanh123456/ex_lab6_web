import { z } from 'zod'

const email = z.string().trim().pipe(z.email({ error: 'Enter a valid email address.' }))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
})

export const registrationSchema = loginSchema.extend({
  displayName: z.string().trim().min(2, 'Enter at least 2 characters.').max(80, 'Use at most 80 characters.'),
  password: z.string().min(8, 'Use at least 8 characters.')
    .regex(/[A-Za-z]/, 'Include a letter.')
    .regex(/[0-9]/, 'Include a number.'),
  passwordConfirmation: z.string().min(1, 'Confirm your password.'),
}).refine((values) => values.password === values.passwordConfirmation, {
  path: ['passwordConfirmation'],
  error: 'Passwords must match.',
})
