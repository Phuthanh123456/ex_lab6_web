# Exercise 2.1 — Developer MCP Workspace Server

Áp dụng [quy tắc cấp gốc](../project_rules.md). Prompt A cung cấp MCP tools chỉ đọc qua stdio. Root được người vận hành chỉ định khi khởi động.

- Dùng MCP TypeScript split SDK v2 và khai báo schema bằng `zod/v4`.
- Mỗi tool đăng ký qua `registerTool`, công bố input/output schema và trả structured output.
- Chặn đường dẫn tuyệt đối, traversal, đường dẫn nhạy cảm và symbolic link/junction. Chỉ đọc tệp văn bản được phép và có giới hạn byte.
- Không chạy lệnh shell, ghi hoặc import mã từ workspace. Phân tích React bằng cú pháp tĩnh.
- Giữ stdout cho frame MCP. Chuyển lỗi có thể dự kiến thành kết quả tool, để lỗi cấp giao thức cho SDK xử lý.
