# Lab 6 · Web Application Development

University of Information Technology (UIT) · Thái Nguyễn Thanh Phú · 24521364

This repository contains eight independent Campus Connect exercises. Each exercise README documents its installation, verification commands and runtime limits.

| Exercise | Product | Focus |
| --- | --- | --- |
| [0.1](ex0.1/README.md) | Campus Identity Portal | React 19, strict TypeScript, Zod, Firebase Auth and accessible dialogs |
| [0.2](ex0.2/README.md) | Campus Social Feed | Native multipart upload and realtime delta synchronization |
| [1.1](ex1.1/README.md) | Campus Media Studio | Authenticated presigned PUT and metadata publishing |
| [1.2](ex1.2/README.md) | Secure Media API | Express 5, Mongoose 8 and validated avatar uploads |
| [2.1](ex2.1/README.md) | Developer MCP Workspace Server | Read-only tools, stdio and loopback Streamable HTTP |
| [2.2](ex2.2/README.md) | Agentic QA Studio | Bounded QA agent and developer-approved accessibility repair |
| [3.1](ex3.1/README.md) | Engineering Quality Dashboard | Task board, Playwright and GitHub Actions quality gates |
| [3.2](ex3.2/README.md) | Developer Skills Portfolio | Evidence-based competency groups and learning roadmap |

## Local verification

Use Node.js 24 and run `npm ci` in the exercise package directory. For Exercise 1.1, install from its workspace root. Follow each README for browser installation, emulators and other integration prerequisites. The [GitHub Actions workflow](.github/workflows/lab6-verification.yml) covers Exercise 3.1.

[Project rules](project_rules.md) · [Agent guidance](AGENTS.md)
