# Agentic QA Studio

Áp dụng [quy tắc chung](../project_rules.md). Kiểm thử QA chỉ nhắm vào fixture localhost do exercise khởi động. Browser MCP chạy trên profile riêng. Agent có tối đa 20 bước và chỉ thấy tool kiểm tra nguồn, đề xuất, yêu cầu phê duyệt và xác minh dữ liệu.

- Chỉ CLI nhận quyết định của developer. Model không được cấp quyền ghi file hoặc tự duyệt.
- Chỉ ghi vào bản sao fixture được cấp quyền sau khi developer xem diff và nhập xác nhận khớp ID.
- Giữ bản gốc có lỗi accessible name để kiểm thử lặp lại.
- Gemini live cần cờ đồng ý rõ ràng và cấu hình từ môi trường.
