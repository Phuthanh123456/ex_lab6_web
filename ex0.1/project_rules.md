# Exercise 0.1 — Campus Identity Portal

Áp dụng [quy tắc cấp gốc](../project_rules.md). Prompt A xây dựng nền tảng xác thực. Prompt B hoàn thiện giao diện Campus Connect và kiểm chứng bằng trình duyệt trên nền tảng đó.

- Mount bằng `createRoot` và chạy trong `StrictMode`.
- Dùng TypeScript strict, native ES modules và Firebase Modular SDK.
- Kiểm tra dữ liệu đầu vào bằng Zod trước khi gọi Firebase.
- Provider quản lý vòng đời observer. Các trường nhập liệu thuộc biểu mẫu và không chi phối subscription.
- Dùng `<dialog>`, nhãn liên kết qua `useId` và gửi dữ liệu qua `form.onSubmit`.
- Chỉ khai báo cấu hình web công khai trong `VITE_*`. Dùng dự án demo và dữ liệu giả cho emulator.
