import { z } from 'zod/v4'
import { publicWorkspaceError, WorkspaceError } from '../security/errors.js'
import { toolErrorOutput } from './schemas.js'

export const maxToolOutputBytes = 256 * 1024

export async function workspaceResult<Schema extends z.ZodObject>(
  schema: Schema,
  run: () => Promise<z.input<Schema>>,
) {
  try {
    const structuredContent = schema.parse(await run())
    const result = { content: [{ type: 'text' as const, text: JSON.stringify(structuredContent) }], structuredContent }
    if (Buffer.byteLength(JSON.stringify(result)) > maxToolOutputBytes) {
      throw new WorkspaceError('OUTPUT_TOO_LARGE', 'The serialized tool result exceeds 256 KiB.')
    }
    return result
  } catch (cause) {
    const { code, message } = publicWorkspaceError(cause)
    const structuredContent = toolErrorOutput.parse({ error: { code, message } })
    return { isError: true as const, content: [{ type: 'text' as const, text: message }], structuredContent }
  }
}
