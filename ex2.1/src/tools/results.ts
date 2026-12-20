import { z } from 'zod/v4'
import { publicWorkspaceError } from '../security/errors.js'
import { toolErrorOutput } from './schemas.js'

export async function workspaceResult<Schema extends z.ZodObject>(
  schema: Schema,
  run: () => Promise<z.input<Schema>>,
) {
  try {
    const structuredContent = schema.parse(await run())
    return { content: [{ type: 'text' as const, text: JSON.stringify(structuredContent) }], structuredContent }
  } catch (cause) {
    const { code, message } = publicWorkspaceError(cause)
    const structuredContent = toolErrorOutput.parse({ error: { code, message } })
    return { isError: true as const, content: [{ type: 'text' as const, text: message }], structuredContent }
  }
}
