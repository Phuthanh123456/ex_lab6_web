# Developer MCP Workspace Server

Exercise 2.1, Prompt A · Lab 6 Web Application Development · UIT. Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

MCP server local cung cấp ba tool chỉ đọc qua stdio. Server dùng `@modelcontextprotocol/server@2.6.0` và `zod@4.6.7` qua import `zod/v4`. Package client `@modelcontextprotocol/client@2.6.0` dùng cho kiểm thử. Registry xác nhận cả hai package có export `./stdio`. Server dùng `serveStdio` và `McpServer.registerTool`, client dùng `StdioClientTransport`. Kiểm thử ghim protocol revision `2026-07-28`. [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28) · [SDK v2 package exports](https://ts.sdk.modelcontextprotocol.io/v2/get-started/packages) · [SDK stdio](https://ts.sdk.modelcontextprotocol.io/v2/serving/stdio).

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

Mở rộng root bằng cách đổi cấu hình host khi khởi động lại. Lỗi khởi động và chẩn đoán của transport đi qua stderr. Prompt A phục vụ stdio. [Sơ đồ Mermaid](docs/architecture.mmd).

## Tools

| Tool | Input | Structured output thành công |
| --- | --- | --- |
| `list_workspace` | `{ path?: string, limit?: integer }`. Dùng `.` hoặc bỏ path để liệt kê root. Mặc định 100, tối đa 200. | `{ path, entries: [{ name, kind }], truncated }`. Chỉ liệt kê một cấp, giới hạn quét 2.048 mục. |
| `read_workspace_file` | `{ path: string }`. Đường dẫn tương đối đến tệp nguồn được phép. | `{ path, bytes, text }`. UTF-8, tối đa 64 KiB. |
| `inspect_component` | `{ path: string }` đến tệp JSX hoặc TSX. | `{ path, hasJsx, imports, exports, componentCandidates, truncated }`. Phân tích AST tĩnh, ứng viên dựa trên tên export PascalCase. |

Lỗi khi xử lý tool trả `isError: true` cùng `structuredContent.error` có `code` và `message`. Ví dụ, file không tồn tại trả `NOT_FOUND` và đường dẫn bị từ chối trả `PATH_DENIED`. Nếu đối số sai schema, SDK chặn trước handler và trả `isError: true` với thông báo validation của SDK. Server tiếp tục phục vụ các lần gọi sau. [MCP tool results](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) · [SDK callTool](https://ts.sdk.modelcontextprotocol.io/v2/clients/calling).

## Phạm vi đọc

Server từ chối đường dẫn tuyệt đối, traversal, ổ đĩa/alternate data stream Windows, tên thiết bị, mục ẩn như `.git` và `.env`, tên liên quan khóa riêng/credential và symbolic link hoặc junction. Nó kiểm tra đường dẫn canonical trong root, đối chiếu định danh tệp với handle đã mở, chặn hard link và chỉ đọc tối đa 64 KiB. Danh sách chỉ hiển thị file có phần mở rộng được phép. Bước đọc kiểm tra thêm UTF-8, dấu hiệu dữ liệu nhị phân và một số mẫu credential phổ biến.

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
| Vitest trên Windows/Node 24 | 22/22 đạt, gồm 17 test filesystem và 5 test stdio. |
| Smoke test trên `dist/index.js` | Client ghim `2026-07-28`, discover đủ ba tool có input/output schema, đọc được source, nhận `PATH_DENIED` cho `.env` và `NOT_FOUND` cho tệp thiếu. Không ghi nhận lỗi giao thức. |
| npm audit | Không phát hiện lỗ hổng tại thời điểm chạy. |
