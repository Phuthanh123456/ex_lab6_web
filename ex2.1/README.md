# Developer MCP Workspace Server

Exercise 2.1 · Lab 6 Web Application Development · UIT. Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

MCP server local cung cấp ba tool chỉ đọc qua stdio và Streamable HTTP. Server dùng `@modelcontextprotocol/server@2.6.0` và `zod@4.6.7` qua import `zod/v4`. Client kiểm thử dùng `@modelcontextprotocol/client@2.6.0` và ghim revision `2026-07-28`. HTTP dùng `createMcpHandler` và `toNodeHandler` của adapter `@modelcontextprotocol/node@2.1.3`. [MCP transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports) · [SDK v2 package exports](https://ts.sdk.modelcontextprotocol.io/v2/get-started/packages) · [SDK stdio](https://ts.sdk.modelcontextprotocol.io/v2/serving/stdio).

## Chạy server

Dùng Node.js 24. Từ `ex2.1`, chạy `npm ci` rồi `npm run build`. Truyền một thư mục được phép đọc bằng biến môi trường `MCP_WORKSPACE_ROOT`. MCP host khởi chạy trực tiếp Node để stdout chỉ chứa frame giao thức. Ví dụ cấu hình host trên Windows:

```json
{
  "mcpServers": {
    "workspace": {
      "command": "node",
      "args": ["D:/PhuThanh/Code/ex_lab6_web_application/ex2.1/dist/index.js"],
      "env": {
        "MCP_WORKSPACE_ROOT": "D:/PhuThanh/Code/ex_lab6_web_application/ex2.1"
      }
    }
  }
}
```

Chọn root bằng cấu hình host khi khởi động. Nếu chạy từ terminal, dùng `npm --silent run start:stdio` để tránh banner npm trên stdout. Đặt `MCP_DEBUG=1` để xem dòng khởi động stdio trên stderr.

Với Streamable HTTP, đặt `MCP_WORKSPACE_ROOT` trong môi trường và chạy `npm run start:http`. Cấu hình MCP client ở chế độ Streamable HTTP với URL `http://127.0.0.1:4331/mcp`. Dùng `MCP_HTTP_PORT` để đổi cổng. Listener luôn chỉ bind `127.0.0.1`, với Host giới hạn ở loopback. Client native có thể bỏ Origin. Khi Origin có mặt, server kiểm tra chính xác scheme, host và port. Mặc định nhận origin của chính server qua `127.0.0.1` hoặc `localhost`. Có thể thêm origin cụ thể, ngăn cách bằng dấu phẩy trong `MCP_HTTP_ALLOWED_ORIGINS`. Origin sai, rỗng hay opaque trả 403.

HTTP dùng chế độ stateless của SDK. Origin guard không cấp CORS hoặc xác thực cho tiến trình local. Dùng MCP client native hoặc proxy local của host. [Sơ đồ Mermaid](docs/architecture.mmd).

## Tools

| Tool | Input | Structured output thành công |
| --- | --- | --- |
| `list_workspace` | `{ path?: string, limit?: integer }`. Dùng `.` hoặc bỏ path để liệt kê root. Mặc định 100, tối đa 200. | `{ path, entries: [{ name, kind }], truncated }`. Chỉ liệt kê một cấp, giới hạn quét 2.048 mục. |
| `read_workspace_file` | `{ path: string }`. Đường dẫn tương đối đến tệp nguồn được phép. | `{ path, bytes, text }`. UTF-8, tối đa 64 KiB. |
| `inspect_component` | `{ path: string }` đến tệp JSX hoặc TSX. | `{ path, hasJsx, imports, exports, componentCandidates, truncated }`. Phân tích AST tĩnh, ứng viên dựa trên tên export PascalCase. |

Lỗi khi xử lý tool trả `isError: true` cùng `structuredContent.error` có `code` và `message`. Ví dụ, file không tồn tại trả `NOT_FOUND` và đường dẫn bị từ chối trả `PATH_DENIED`. Nếu đối số sai schema, SDK chặn trước handler và trả `isError: true` với thông báo validation của SDK. Server tiếp tục phục vụ các lần gọi sau. [MCP tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) · [SDK callTool](https://ts.sdk.modelcontextprotocol.io/v2/clients/calling).

## Phạm vi đọc

Server từ chối đường dẫn tuyệt đối, traversal, ổ đĩa/alternate data stream Windows, tên thiết bị, mục ẩn như `.git` và `.env`, tên liên quan khóa riêng/credential và symbolic link hoặc junction. Nó kiểm tra cả đường dẫn yêu cầu và đường dẫn canonical, đối chiếu định danh tệp với handle đã mở, chặn hard link và chỉ đọc tối đa 64 KiB. Kết quả tool sau JSON serialization có giới hạn 256 KiB. Danh sách chỉ hiển thị file có phần mở rộng được phép. Bước đọc kiểm tra thêm UTF-8, dấu hiệu dữ liệu nhị phân và một số mẫu credential phổ biến.

Các kiểm tra này dành cho workspace local do người vận hành quản lý. Nội dung được trả về dưới dạng dữ liệu không tin cậy. Cơ chế dò mẫu không nhận diện được mọi bí mật và không thay thế quyền truy cập của hệ điều hành khi tiến trình khác có thể đồng thời thay đổi cây thư mục.

## Kiểm chứng

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Suite stdio khởi động server thật bằng client SDK, gọi `tools/list` và `tools/call` với protocol được ghim. Suite filesystem tạo fixture riêng để kiểm tra path policy, junction Windows, hard link, file lớn, dữ liệu nhị phân và nội dung credential giả. [Bằng chứng chạy với bản build](docs/stdio-verification.json).

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| Typecheck, lint và build | Cả ba lệnh thoát với mã 0. |
| Vitest trên Windows/Node 24 | 27/27 đạt. Bao gồm raw stdio stdout/stderr, HTTP Origin 403, cleanup, sensitive junction alias và giới hạn output. |
| Smoke test trên `dist/index.js` | Client ghim `2026-07-28`, discover đủ ba tool có input/output schema, đọc được source, nhận `PATH_DENIED` cho `.env` và `NOT_FOUND` cho tệp thiếu. Không ghi nhận lỗi giao thức. |
| npm audit | Không phát hiện lỗ hổng tại thời điểm chạy. |

Sau khi build, chạy `npm run verify:protocol` để client SDK gọi cả hai transport, kiểm tra schema, lỗi và việc listener đóng. Kết quả được lưu tại [transport-verification.json](docs/transport-verification.json).
