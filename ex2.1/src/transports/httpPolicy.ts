export function parseOrigins(value = ''): string[] {
  return value.split(',').map((entry) => entry.trim()).filter(Boolean).map((entry) => {
    if (!URL.canParse(entry)) throw new Error('Set exact HTTP origins in MCP_HTTP_ALLOWED_ORIGINS.')
    const url = new URL(entry)
    if (entry.includes('*') || !['http:', 'https:'].includes(url.protocol) || url.origin !== entry) {
      throw new Error('Set exact HTTP origins in MCP_HTTP_ALLOWED_ORIGINS.')
    }
    return url.origin
  })
}
