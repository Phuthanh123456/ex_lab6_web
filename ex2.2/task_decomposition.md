# WBS — Exercise 2.2

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| QA01 | SDK verification | `package.json`, `README.md` | — | API và phiên bản thực | Registry, docs, typecheck |
| QA02 | Agent engine | `src/agent.ts` | QA01 | ToolLoopAgent và trace | Vitest |
| QA03 | Tool registration | `src/agent.ts`, `src/repair.ts` | QA02 | Bốn tool có input/output | Vitest |
| QA04 | Loop termination | `src/agent.ts` | QA02 | Tối đa 20 bước, deadline và stop reason | Mock model |
| QA05 | Human approval | `src/repair.ts`, `src/local.ts` | QA03 | Quyết định từ host, fail-closed | Approve/reject tests |
| QA06 | Workspace security | `src/repair.ts` | QA05 | Chặn escape, sensitive, stale context | Fixture tests |
| QA07 | Model integration | `src/models.ts`, `src/local.ts` | QA01 | Mock mặc định, Gemini opt-in | Build và offline tests |
| QA08 | Browser MCP integrations | `src/mcp.ts`, `fixtures/` | QA01 | Snapshot, DevTools, custom MCP | Chạy client thật |
| QA09 | Repair workflow | `src/local.ts` | QA05–QA08 | Quan sát, đề xuất, duyệt và verify | Local demo |
| QA10 | End-to-end verification | `tests/`, `docs/` | QA09 | Checks, evidence và cleanup | Vitest và chạy thật |

## Kết quả kiểm chứng

- **QA01–QA04** — Các phiên bản SDK nằm trong lockfile. TypeScript kiểm tra API đã dùng. Vitest xác nhận agent dừng ở 20 bước và xử lý input không hợp lệ, lỗi model và timeout.
- **QA05–QA06** — Vitest xác nhận duyệt đúng mới ghi, từ chối hoặc thiếu duyệt không ghi, model không thể tự apply, bản vá hết hiệu lực khi source đổi và đường dẫn ngoài phạm vi bị chặn.
- **QA07** — Demo dùng mock model. Google GenAI khám phá tool qua Streamable HTTP loopback. Chưa gọi model Gemini live.
- **QA08** — Playwright MCP, Chrome DevTools MCP và MCP server của Exercise 2.1 chạy thật. JSON ghi snapshot, thao tác bàn phím, console, network, CORS, byte và LCP. INP không được đo.
- **QA09** — Đã chạy cả luồng từ chối và luồng người dùng duyệt diff. Sau khi áp dụng vào bản sao tạm, Playwright xác nhận textbox có tên truy cập `Study topic`.
- **QA10** — Typecheck, lint, build và 9 tests đạt. `npm audit` ghi nhận 0 lỗ hổng tại thời điểm chạy. [Bằng chứng luồng từ chối](docs/qa-rejected.json), [bằng chứng luồng được duyệt](docs/qa-approved.json).
