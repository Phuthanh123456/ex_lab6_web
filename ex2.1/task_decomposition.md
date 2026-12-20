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

## Prompt B

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| MCP-B01 | Stdio và chọn transport | `src/index.ts`, `src/transports/stdio.ts`, `package.json` | MCP-A01–A03 | CLI giữ default stdio, stdout chỉ có JSON-RPC và debug chuyển stderr | Chuỗi frame raw bằng tiến trình Node |
| MCP-B02 | Streamable HTTP | `src/transports/http.ts`, `src/transports/httpPolicy.ts`, `tests/http.test.ts` | MCP-A03 | Adapter xác minh, bind loopback, Origin/Host được kiểm tra, cleanup listener | MCP SDK Client và HTTP 403 thực tế |
| MCP-B03 | Workspace và output | `src/security/`, `src/tools/results.ts`, `tests/` | MCP-A02 | Chặn sensitive aliases và giới hạn JSON, không lộ đường dẫn tuyệt đối | Fixture symlink/junction và gọi tool output lớn |
| MCP-B04 | Demo và bàn giao | `scripts/`, `README.md`, `docs/`, `task_decomposition.md` | MCP-B01–B03 | Script API thật, evidence, kiến trúc và commit atomic | Chạy verification, quality gates và staging |

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| MCP-B01 | Hoàn thành | Kiểm thử tiến trình raw xác nhận initialize và tools/list đều là frame JSON-RPC, debug chỉ ở stderr và EOF đóng tiến trình. |
| MCP-B02 | Hoàn thành | Adapter Node 2.1.3. SDK client ghim 2026-07-28 khám phá và gọi tool qua HTTP. Origin khác cổng, sai hoặc opaque trả 403. Listener đóng sau cleanup. |
| MCP-B03 | Hoàn thành | Fixture junction trỏ vào thư mục nhạy cảm bị từ chối, kiểm tra path canonical và giới hạn serialized output 256 KiB. |
| MCP-B04 | Hoàn thành | 27/27 kiểm thử đạt, typecheck, lint, build và script chạy thật trên bản build. README, Mermaid và JSON kết quả đã cập nhật. |
