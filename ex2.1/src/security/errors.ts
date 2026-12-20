export const workspaceErrorCodes = [
  'PATH_DENIED', 'NOT_FOUND', 'NOT_A_DIRECTORY', 'NOT_A_FILE',
  'FILE_TOO_LARGE', 'UNSUPPORTED_FILE', 'SENSITIVE_CONTENT', 'WORKSPACE_UNAVAILABLE', 'OUTPUT_TOO_LARGE',
] as const

type WorkspaceErrorCode = typeof workspaceErrorCodes[number]

export class WorkspaceError extends Error {
  constructor(readonly code: WorkspaceErrorCode, message: string) {
    super(message)
  }
}

export function publicWorkspaceError(cause: unknown): WorkspaceError {
  if (cause instanceof WorkspaceError) return cause
  const code = cause && typeof cause === 'object' && 'code' in cause ? cause.code : undefined
  switch (code) {
    case 'ENOENT':
    case 'ENOTDIR':
      return new WorkspaceError('NOT_FOUND', 'The requested workspace path does not exist.')
    case 'EPERM':
    case 'EACCES':
    case 'ELOOP':
      return new WorkspaceError('PATH_DENIED', 'The workspace path is not accessible.')
    default:
      return new WorkspaceError('WORKSPACE_UNAVAILABLE', 'The workspace operation could not be completed.')
  }
}
