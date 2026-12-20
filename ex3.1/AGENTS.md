# Engineering Quality Dashboard

This file applies inside `ex3.1/`. Its exercise-specific instructions take precedence over overlapping root guidance. The root [AGENTS.md](../AGENTS.md) still applies to repository-wide scope, security and Git.

- Use Node.js 24 and run `npm ci` from this directory.
- Keep React rendering in `src/App.tsx` and pure task operations in `src/tasks.ts`. Compute filters and statistics from the task collection during rendering.
- Use native, keyboard-accessible controls and preserve focus when a task row is removed. Keep unit tests in `tests/` focused on observable task behavior.
- Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Follow the README for browser verification.
- For Prompt A, report browser smoke evidence separately from automated E2E. GitHub Actions and the persistent browser E2E suite belong to subsequent work.
