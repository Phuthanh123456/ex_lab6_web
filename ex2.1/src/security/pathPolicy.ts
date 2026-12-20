import { extname } from 'node:path'
import { WorkspaceError } from './errors.js'

const blockedNames = new Set([
  'node_modules', 'dist', 'coverage', 'vendor', '__pycache__', 'private', 'keys',
])
const privateName = /credentials?|secrets?|service[-_ ]?accounts?|private[-_ ]?keys?|keystore|id_(rsa|ecdsa|ed25519|dsa)/i
const deviceName = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i
// eslint-disable-next-line no-control-regex -- Literal control bytes are forbidden in path components.
const forbiddenNameCharacters = /[<>:"/\\|?*\u0000-\u001f\u007f]/u
const sourceExtensions = new Set([
  '.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.css', '.scss',
  '.html', '.vue', '.svelte', '.json', '.md', '.mdx', '.mmd', '.txt', '.yaml',
  '.yml', '.toml', '.xml', '.py', '.go', '.rs', '.java', '.sql',
])

export function allowedName(name: string): boolean {
  return name.length > 0 && name.trim() === name && !name.startsWith('.') && !name.endsWith('.')
    && !forbiddenNameCharacters.test(name)
    && !deviceName.test(name) && !blockedNames.has(name.toLowerCase()) && !privateName.test(name)
}

export function workspaceSegments(path: string, allowRoot: boolean): string[] {
  if (allowRoot && path === '.') return []
  const segments = path.split(/[\\/]/)
  if (!segments.every(allowedName)) {
    throw new WorkspaceError('PATH_DENIED', 'Use an allowed relative workspace path.')
  }
  return segments
}

export function allowedTextExtension(name: string): boolean {
  return sourceExtensions.has(extname(name).toLowerCase())
}
