# Exercise 1.2 — Secure Media API

Áp dụng [quy tắc cấp gốc](../project_rules.md). Secure Media API là backend độc lập dùng Express 5, Mongoose 8 và TypeScript strict. Prompt A triển khai xác thực, signing API và Post schema. Route avatar có auth guard và phản hồi trạng thái chưa hỗ trợ. Multipart và Multer thuộc Prompt B.

- Dùng async/await, Express 5 promise forwarding và một error middleware tập trung.
- Lấy UID từ Firebase Admin đã xác minh. Không nhận danh tính, storage key hoặc thời hạn từ client.
- Dùng AWS SDK v3 cho presigned PUT. Ký `Content-Type` và số byte khai báo bằng các header bắt buộc.
- MongoDB chỉ chứa metadata bài viết. Dữ liệu nhị phân được gửi trực tiếp đến storage.
- Chỉ dùng cấu hình fixture trong kiểm thử cục bộ. Không đưa token, URL ký hoặc thông tin xác thực vào log.
