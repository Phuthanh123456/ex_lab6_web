# Engineering Quality Dashboard

Exercise 3.1 · Lab 6 Web Application Development · UIT

Campus Connect's task board tracks verification work. Add a titled task, complete or reopen it, delete it, or filter the task list. The summary counts and completion percentage reflect the full collection. The demo keeps tasks in memory and restores the starter tasks on reload.

## Setup

From `ex3.1/` with Node.js 24 and npm, run:

```powershell
npm ci
npm run dev
```

Open the loopback URL printed by Vite. The application requires no environment variables or external services.

## Checks

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

Vitest exercises the pure task module, including valid input, blank and oversized titles, toggle, delete, filters and statistics for an empty collection. For a local browser smoke check, open the preview, use Tab to focus the title field, submit an empty then a valid title with Enter, select Active with the arrow keys and complete a task with Space. Check the completion percentage, switch to Completed, and delete tasks until the empty state appears. Repeat on a narrow viewport and check the browser console.

The [Chrome smoke evidence](docs/browser-smoke.json) records the checks on the Vite production preview at 1440 × 900 and 390 × 900. No browser errors were observed in either session. The persistent Playwright suite and GitHub Actions workflow belong to subsequent work.

## Repository guidance

[Root AGENTS.md](../AGENTS.md) defines repository-wide rules. [Scoped AGENTS.md](AGENTS.md) takes precedence for overlapping instructions inside this exercise. See the [WBS](task_decomposition.md) and [architecture diagram](docs/architecture.mmd).

Official references consulted for this implementation include [React createRoot](https://react.dev/reference/react-dom/client/createRoot), [Vite](https://vite.dev/guide/) and [Vitest](https://vitest.dev/guide/).
