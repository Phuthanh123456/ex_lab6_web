import { z } from 'zod'

const optionalText = z.string().trim().optional().transform((value) => value || undefined)
const storageUrl = z.url({ protocol: /^https?$/ }).refine((value) => {
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  return (url.protocol === 'https:' || local) && !url.username && !url.password && !url.search && !url.hash
})

const settingsSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(0).max(65535).default(4321),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  FIREBASE_AUTH_MODE: z.enum(['live', 'emulator']).default('live'),
  FIREBASE_PROJECT_ID: z.string().trim().min(1),
  FIREBASE_AUTH_EMULATOR_HOST: optionalText,
  S3_REGION: z.string().trim().min(1),
  S3_BUCKET: z.string().trim().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/),
  S3_ENDPOINT: optionalText.pipe(storageUrl.optional()),
  S3_FORCE_PATH_STYLE: z.enum(['true', 'false']).default('false'),
  S3_ACCESS_KEY_ID: optionalText,
  S3_SECRET_ACCESS_KEY: optionalText,
  S3_PRESIGN_TTL_SECONDS: z.coerce.number().int().min(1).max(300).default(120),
}).superRefine((env, ctx) => {
  const emulatorHost = env.FIREBASE_AUTH_EMULATOR_HOST
  if (env.FIREBASE_AUTH_MODE === 'emulator'
    ? env.NODE_ENV === 'production' || !emulatorHost || !/^[\w.-]+:\d+$/.test(emulatorHost)
    : Boolean(emulatorHost)) {
    ctx.addIssue({ code: 'custom', path: ['FIREBASE_AUTH_EMULATOR_HOST'], message: 'Invalid Firebase auth mode or emulator host.' })
  }
  const keys = [env.S3_ACCESS_KEY_ID, env.S3_SECRET_ACCESS_KEY]
  if (keys.some((value) => value?.startsWith('replace_with_')) || keys.filter(Boolean).length === 1) {
    ctx.addIssue({ code: 'custom', path: ['S3_ACCESS_KEY_ID'], message: 'Configure both S3 keys or use the AWS credential chain.' })
  }
})

export function readSettings(input: NodeJS.ProcessEnv = process.env) {
  const result = settingsSchema.safeParse(input)
  if (!result.success) {
    // Report invalid field names without echoing URI credentials or private keys.
    const fields = result.error.issues.map(({ path }) => path.join('.'))
    throw new Error(`Invalid configuration for ${[...new Set(fields)].join(', ')}.`)
  }
  const env = result.data
  return {
    host: env.API_HOST,
    port: env.PORT,
    mongoUri: env.MONGODB_URI,
    auth: {
      mode: env.FIREBASE_AUTH_MODE,
      projectId: env.FIREBASE_PROJECT_ID,
      emulatorHost: env.FIREBASE_AUTH_EMULATOR_HOST,
    },
    storage: {
      bucket: env.S3_BUCKET,
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT,
      forcePathStyle: env.S3_FORCE_PATH_STYLE === 'true',
      credentials: env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
        : undefined,
      ttlSeconds: env.S3_PRESIGN_TTL_SECONDS,
    },
  }
}

export type Settings = ReturnType<typeof readSettings>
