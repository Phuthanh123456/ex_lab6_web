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
npx playwright install chromium
npm run test:e2e
npm run build
```

Vitest checks the pure task module, including validation and statistics. Playwright starts its own Vite server on port 4173 and tests the task flow with Chromium in headless desktop and mobile projects. The desktop tests cover invalid input, adding, completing, filtering, deleting and keyboard focus. The mobile test checks the add-to-completion flow with touch interactions and checks for horizontal overflow.

## Continuous integration

[Lab 6 Verification](../.github/workflows/lab6-verification.yml) runs for relevant pushes and pull requests and supports manual dispatch. It installs Node.js 24, locked dependencies and Chromium on Ubuntu. TypeScript, ESLint, Vitest and Playwright are required steps in the job. Any failure fails the job.

The workflow was validated locally with actionlint. It has not run on GitHub because a repository URL has not been supplied.

## Evidence

- [Dashboard](docs/dashboard.png) and [completed filter](docs/completed-filter.png) from the Playwright run.
- [Vitest results](docs/vitest-results.png) and [Playwright results](docs/playwright-results.png) from local command output.
- [Prompt A preview smoke check](docs/browser-smoke.json).

On PowerShell, regenerate the two application screenshots with `$env:CAPTURE_E2E = '1'` before running `npm run test:e2e`. Clear the flag afterward with `Remove-Item Env:CAPTURE_E2E`.

## Repository guidance

[Root AGENTS.md](../AGENTS.md) defines repository-wide rules. [Scoped AGENTS.md](AGENTS.md) takes precedence for overlapping instructions inside this exercise. See the [WBS](task_decomposition.md) and [architecture diagram](docs/architecture.mmd).

Official references consulted include [React createRoot](https://react.dev/reference/react-dom/client/createRoot), [Vite](https://vite.dev/guide/), [Vitest](https://vitest.dev/guide/), [Playwright CI](https://playwright.dev/docs/ci) and [Playwright web server](https://playwright.dev/docs/test-webserver).
