# Exercise 0.2 — Campus Social Feed

Áp dụng [quy tắc cấp gốc](../project_rules.md). Prompt A xây dựng feed, composer và backend demo cục bộ để kiểm chứng HTTP multipart. Pusher và đồng bộ realtime thuộc prompt sau.

- Dùng React 19, TypeScript strict, Zod và HTML ngữ nghĩa.
- Dùng browser FormData và để trình duyệt tạo multipart boundary. Attachment tùy chọn, chỉ nhận PNG, JPEG hoặc WebP tối đa 5 MiB.
- Xác thực payload ở biên API và định nghĩa schema riêng cho delta realtime tương lai.
- Dùng `post._id` làm React key. Các thao tác bài viết phải dùng button và hoạt động bằng bàn phím.
- Dữ liệu mẫu dùng danh tính giả theo vai trò. Backend demo lưu trong bộ nhớ và chạy trên localhost cùng Vite.
