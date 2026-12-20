# Agentic QA Studio

Exercise 2.2 · Lab 6 Web Application Development · UIT

Agentic QA Studio checks a local Campus Study Desk fixture with Playwright MCP and Chrome DevTools MCP. The fixture intentionally omits the accessible label on one input. The CLI serves a temporary copy and displays a targeted diff. A developer can authorize applying that exact proposal to the copy and checking it again in the browser.

## Run locally

Use Node.js 24 and Chrome or Chromium. Run from `ex2.2`. If Chrome is outside its default location, set `CHROME_PATH` to the browser executable.

```powershell
npm ci
npm --prefix ../ex2.1 ci
npm --prefix ../ex2.1 run build
npm run qa:local
```

At the interactive prompt, review the diff and type the displayed `approve <proposal-id>` command or `reject`. EOF, timeout and incorrect approval leave the copy unchanged. Use `npm run qa:local -- --reject` for a reproducible rejection run or `npm run qa:local -- --review-only` to omit approval. The browser sessions and the temporary copy are cleaned up when the run finishes.

## Runtime boundaries

- The mock model runs by default. The AI SDK ToolLoopAgent records steps and tool results and caps the run at 20 steps. The model can inspect and propose but cannot authorize a write. The host applies only a pending, explicitly approved diff against the original file contents.
- Source access is limited to validated text files in the authorized workspace. Sensitive paths, path escapes, links and oversized sources are rejected. The repair flow assumes exclusive control of the temporary fixture.
- Playwright and DevTools use isolated browser sessions and stdio MCP. Exercise 2.1 runs as a separate server and provides source access via stdio. The Google GenAI bridge checks tool discovery through a separate loopback Streamable HTTP connection with `mcpToTool`.
- Copy `.env.example` to `.env` and supply `GEMINI_API_KEY` and `GEMINI_MODEL` only for an authorized live run. Pass `--live` for the Gemini model through AI SDK, or `--live --native-gemini` to additionally make the native Google GenAI call. The live paths require credentials and were not exercised in this submission.

## Evidence and checks

The CLI saves browser snapshots, keyboard interaction, console errors, network requests, request headers, browser resource timing, agent steps, the proposed diff and the review decision to `docs/qa-<decision>.json`. Timings use milliseconds and sizes use bytes. INP remains null because this workflow does not measure a representative interaction latency. The accessibility snapshot is evidence for the tested controls and interaction.

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

See [architecture](docs/architecture.mmd) and [WBS](task_decomposition.md).

Both [approval](docs/qa-approved.json) and [rejection](docs/qa-rejected.json) were exercised with real MCP browser sessions and the mock model. After developer approval, Playwright observed the accessible name `Study topic` on the patched temporary copy.

SDK references used during implementation are the [AI SDK ToolLoopAgent](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent), [AI SDK test helpers](https://ai-sdk.dev/docs/ai-sdk-core/testing), [AI SDK Gemini provider](https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai), [Playwright MCP capabilities](https://playwright.dev/mcp/capabilities), [Chrome DevTools MCP tools](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md) and [Google GenAI SDK](https://googleapis.github.io/js-genai/).
