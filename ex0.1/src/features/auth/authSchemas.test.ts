import { describe, expect, it } from 'vitest'
import { loginSchema, registrationSchema } from './authSchemas'

const valid = {
  displayName: '  Campus Student  ',
  email: '  student@example.test  ',
  password: 'Campus123!',
  passwordConfirmation: 'Campus123!',
}

describe('auth validation', () => {
  it('trims the identity fields without changing the password', () => {
    expect(registrationSchema.parse(valid)).toEqual({
      ...valid, displayName: 'Campus Student', email: 'student@example.test',
    })
    expect(loginSchema.parse({ email: valid.email, password: ' p ' }).password).toBe(' p ')
  })

  it.each([
    ['displayName', '  '],
    ['email', 'invalid-email'],
    ['password', 'short'],
    ['password', 'abcdefgh'],
    ['password', '12345678'],
    ['passwordConfirmation', 'different'],
  ] as const)('rejects invalid %s (%s)', (field, value) => {
    const result = registrationSchema.safeParse({ ...valid, [field]: value })
    expect(result.error?.issues.some((issue) => issue.path[0] === field)).toBe(true)
  })

  it('requires login credentials', () => {
    expect(loginSchema.safeParse({ email: 'broken', password: '' }).success).toBe(false)
  })
})
