import { S3Client } from '@aws-sdk/client-s3'
import type { ServerConfig } from './env.js'

export function createStorageClient(config: ServerConfig) {
  const accessKeyId = config.S3_ACCESS_KEY_ID
  const secretAccessKey = config.S3_SECRET_ACCESS_KEY
  return new S3Client({
    region: config.S3_REGION,
    endpoint: config.S3_ENDPOINT,
    forcePathStyle: config.S3_FORCE_PATH_STYLE,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
  })
}
