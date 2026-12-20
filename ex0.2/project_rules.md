# Exercise 0.2 — Campus Social Feed

Áp dụng [quy tắc cấp gốc](../project_rules.md). Prompt A xây dựng feed và backend demo multipart. Prompt B thêm Pusher Channels và adapter SSE cục bộ để kiểm thử đồng bộ giữa hai phiên.

- Dùng React 19, TypeScript strict, Zod và HTML ngữ nghĩa.
- Dùng browser FormData và để trình duyệt tạo multipart boundary. Attachment tùy chọn, chỉ nhận PNG, JPEG hoặc WebP tối đa 5 MiB.
- Xác thực payload ở biên API và trước khi áp dụng delta realtime. Chỉ tải snapshot khi khởi tạo hoặc khi người dùng bấm thử lại sau lỗi.
- Đăng ký realtime theo vòng đời của feed. Cleanup listener, subscription, kết nối và request khi unmount.
- Chỉ đưa cấu hình công khai vào `VITE_*`. Phân biệt kết quả Pusher live với sự kiện mô phỏng qua SSE.
- Dùng `post._id` làm React key. Các thao tác bài viết phải dùng button và hoạt động bằng bàn phím.
- Dữ liệu mẫu dùng danh tính giả theo vai trò. Backend demo lưu trong bộ nhớ và chạy trên localhost cùng Vite.
