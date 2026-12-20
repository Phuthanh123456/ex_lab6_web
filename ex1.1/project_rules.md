# Exercise 1.1 — Campus Media Studio

Áp dụng [quy tắc cấp gốc](../project_rules.md). Prompt A dựng nền tảng và API cấp URL PUT. Prompt B hoàn thiện đăng nhập, direct upload và xuất bản metadata sau khi kiểm tra object.

- Client và server dùng TypeScript strict và ESM.
- UID xác minh từ Firebase ID token là nguồn xác định chủ sở hữu.
- API nhận JSON metadata. Byte ảnh đi trực tiếp tới object storage theo URL PUT. MongoDB chỉ chứa metadata.
- URL PUT có thời hạn ngắn, key do server tạo và chữ ký ràng buộc header bắt buộc. Không đưa thông tin xác thực AWS/R2 hoặc Firebase Admin vào client.
- Chỉ dùng tài nguyên cục bộ và tài khoản fixture khi kiểm thử emulator.
- Chỉ gửi Firebase ID token tới application API. Request PUT dùng URL và hai header do API ký.
- Completion kiểm tra chủ sở hữu, thời hạn, MIME/size từ storage và unique index theo upload ID. Client chỉ gửi upload ID và caption.
