import { CreateBucketCommand, S3ServiceException } from '@aws-sdk/client-s3'
import { readConfig } from '../src/config/env.js'
import { createStorageClient } from '../src/config/storage.js'
import { assertLocalStorage } from './localStorage.js'

const config = readConfig()
assertLocalStorage(config)
const client = createStorageClient(config)
try {
  await client.send(new CreateBucketCommand({ Bucket: config.S3_BUCKET }))
  console.info('Local upload bucket created.')
} catch (error) {
  if (!(error instanceof S3ServiceException) || error.name !== 'BucketAlreadyOwnedByYou') throw error
  console.info('Local upload bucket already exists.')
} finally {
  client.destroy()
}
