# Exercise 1.1 — Campus Media Studio

Áp dụng [quy tắc cấp gốc](../project_rules.md). Prompt A dựng client React 19 và backend Express 5, Mongoose 8. Phạm vi thực thi là xác thực yêu cầu cấp URL PUT và lưu upload grant. Luồng upload trên giao diện và xác nhận media để tạo bài thuộc prompt sau.

- Client và server dùng TypeScript strict và ESM.
- UID xác minh từ Firebase ID token là nguồn xác định chủ sở hữu.
- API nhận JSON metadata. Byte ảnh đi trực tiếp tới object storage theo URL PUT. MongoDB chỉ chứa metadata.
- URL PUT có thời hạn ngắn, key do server tạo và chữ ký ràng buộc header bắt buộc. Không đưa thông tin xác thực AWS/R2 hoặc Firebase Admin vào client.
- Chỉ dùng tài nguyên cục bộ và tài khoản fixture khi kiểm thử emulator.
