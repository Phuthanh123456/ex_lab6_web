import { z } from 'zod'

const optionalValue = z.preprocess(
  (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().min(1).optional(),
)
const optionalEndpoint = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.url({ protocol: /^https?$/ }).refine((value) => {
    if (!URL.canParse(value)) return false
    const endpoint = new URL(value)
    return !endpoint.username && !endpoint.password && !endpoint.search && !endpoint.hash
  }).optional(),
)
const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(0).max(65535).default(4311),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  FIREBASE_AUTH_MODE: z.enum(['emulator', 'live']).default('live'),
  FIREBASE_PROJECT_ID: z.string().trim().min(1),
  FIREBASE_AUTH_EMULATOR_HOST: optionalValue,
  S3_BUCKET: z.string().trim().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/),
  S3_REGION: z.string().trim().min(1),
  S3_ENDPOINT: optionalEndpoint,
  S3_FORCE_PATH_STYLE: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  S3_ACCESS_KEY_ID: optionalValue,
  S3_SECRET_ACCESS_KEY: optionalValue,
  S3_PRESIGN_TTL_SECONDS: z.coerce.number().int().min(1).max(300).default(120),
}).superRefine((env, ctx) => {
  const emulatorHost = env.FIREBASE_AUTH_EMULATOR_HOST
  if (env.FIREBASE_AUTH_MODE === 'emulator') {
    if (env.NODE_ENV === 'production' || !emulatorHost || !/^[\w.-]+:\d+$/.test(emulatorHost)) {
      ctx.addIssue({ code: 'custom', path: ['FIREBASE_AUTH_EMULATOR_HOST'],
        message: 'Emulator mode requires host:port and a non-production environment.' })
    }
  } else if (emulatorHost) {
    ctx.addIssue({ code: 'custom', path: ['FIREBASE_AUTH_EMULATOR_HOST'],
      message: 'Remove the emulator host when using live Firebase authentication.' })
  }

  const { S3_ACCESS_KEY_ID: accessKey, S3_SECRET_ACCESS_KEY: secretKey } = env
  if (Boolean(accessKey) !== Boolean(secretKey) || [accessKey, secretKey].some((value) => value?.startsWith('replace_with_'))) {
    ctx.addIssue({ code: 'custom', path: ['S3_ACCESS_KEY_ID'],
      message: 'Supply both real keys or omit both to use the AWS credential chain.' })
  }
})

export type ServerConfig = z.infer<typeof configSchema>

export function readConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const result = configSchema.safeParse(env)
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))]
    throw new Error(`Invalid server configuration: ${fields.join(', ')}.`)
  }
  return result.data
}
