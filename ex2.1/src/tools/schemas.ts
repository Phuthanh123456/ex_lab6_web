import { z } from 'zod/v4'
import { workspaceErrorCodes } from '../security/errors.js'
import { maxFileBytes } from '../security/workspace.js'

const relativePath = z.string().min(1).max(512).describe('Path relative to the configured workspace root.')

export const listInput = z.strictObject({
  path: relativePath.optional().describe('Directory to list. Omit or use "." for the root.'),
  limit: z.number().int().min(1).max(200).optional().describe('Maximum entries to return. Defaults to 100.'),
})
export const listOutput = z.strictObject({
  path: relativePath,
  entries: z.array(z.strictObject({ name: z.string(), kind: z.enum(['file', 'directory']) })).max(200),
  truncated: z.boolean(),
})

export const fileInput = z.strictObject({ path: relativePath })
export const readOutput = z.strictObject({
  path: relativePath,
  bytes: z.number().int().min(0).max(maxFileBytes),
  text: z.string(),
})

export const inspectOutput = z.strictObject({
  path: relativePath,
  hasJsx: z.boolean(),
  imports: z.array(z.string()).max(100),
  exports: z.array(z.string()).max(100),
  componentCandidates: z.array(z.string()).max(100),
  truncated: z.boolean(),
})

export const toolErrorOutput = z.strictObject({
  error: z.strictObject({ code: z.enum(workspaceErrorCodes), message: z.string() }),
})
