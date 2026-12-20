# Lab 6 repository guidance

This repository contains eight independent exercises in `ex0.1`, `ex0.2`, `ex1.1`, `ex1.2`, `ex2.1`, `ex2.2`, `ex3.1` and `ex3.2`. Read the root [project rules](project_rules.md) and the target exercise's README, project rules and WBS before editing.

## Scope

- Edit the requested exercise and any root files explicitly required by the task. Keep dependencies and source within their owning exercise. Keep a single Git repository at the workspace root.
- Apply this guidance throughout the repository. An `AGENTS.md` closer to a file takes precedence when guidance overlaps and otherwise extends these rules. Explicit user instructions govern the current task.

## Setup and verification

- Use the Node.js version documented by the exercise. Run `npm ci` in the directory with the relevant lockfile. For exercises with separate client and server packages, follow their README for both.
- Run the exercise's documented scripts from its package directory. Common scripts are `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` and `npm run build`. Check `package.json` for the actual scripts.
- Run browser E2E when configured. Install the documented browser and run the exercise's E2E script. Record unavailable checks and distinguish browser smoke checks, automated E2E and live integrations.
- Verify each WBS task against its acceptance criteria. Record actual commands and results, and include screenshots or execution evidence when applicable.

## Implementation and security

- Use strict TypeScript, typed module boundaries, semantic HTML and keyboard-accessible controls. Follow local naming and formatting conventions and verify library APIs against official documentation.
- Keep credentials out of source, browser configuration and commits. Use placeholders in environment templates and use authorized test resources for integrations.

## Git and pull requests

- Keep commits atomic. Review `git status`, staged paths and `git diff --cached --check` before committing. Preserve unrelated changes.
- In a PR, identify the exercise and prompt, summarize the change, list verification commands and results, and link any applicable evidence. Include configuration changes and known limits.
- Push only when requested and a destination is provided. Preserve repository history.
