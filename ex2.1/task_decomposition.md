# WBS — Exercise 2.1, Prompt A

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| MCP-A01 | Đối chiếu SDK và nền tảng Node | `package.json`, `tsconfig*.json`, `eslint.config.js`, `src/transports/` | — | Split SDK và stdio đúng API, Node ESM, strict, giao thức 2026-07-28 | npm registry, tài liệu và bắt tay MCP |
| MCP-A02 | Chính sách workspace | `src/security/`, `tests/workspace.test.ts` | MCP-A01 | Root cố định, chặn đường dẫn nhạy cảm và symlink/junction, giới hạn văn bản | Kiểm thử đường dẫn và file fixtures |
| MCP-A03 | Tool contracts | `src/server/`, `src/tools/` | MCP-A01–A02 | List/read/inspect có schema, structured result và lỗi dự kiến | Kiểm thử discovery và callTool qua stdio |
| MCP-A04 | Tích hợp và bàn giao | `tests/`, `README.md`, `docs/` | MCP-A01–A03 | Typecheck/lint/tests/build, evidence runtime, Mermaid và commit atomic | Chạy toàn bộ kiểm tra và rà soát staging |

## Kết quả kiểm chứng

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| MCP-A01 | Hoàn thành | Registry và exports thực tế xác nhận split SDK 2.6.0 cùng hai subpath stdio. Client ghim 2026-07-28 gọi qua bản build thành công. |
| MCP-A02 | Hoàn thành | 17/17 test filesystem đạt, gồm junction Windows, hard link, path traversal, absolute path, sensitive file, file lớn và binary. |
| MCP-A03 | Hoàn thành | 5/5 test stdio đạt, gồm discovery, schema output, static JSX/TSX, lỗi có cấu trúc và invalid schema không đóng server. |
| MCP-A04 | Hoàn thành | Typecheck, lint và build đạt, audit báo 0, README có giới hạn vận hành, Mermaid và JSON smoke test. |
