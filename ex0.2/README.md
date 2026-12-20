# Campus Social Feed

Exercise 0.2, Prompt A của Lab 6 Web Application Development (UIT). Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

Campus Social Feed hỗ trợ xem bài, đăng caption kèm ảnh tùy chọn, Like và Save. Dữ liệu mẫu gồm các nhóm sinh hoạt hư cấu liên quan đời sống sinh viên.

## Chạy local demo

Tại thư mục `ex0.2`, dùng Node.js 24 và npm.

```sh
npm ci
npm run dev
```

Mở URL localhost Vite in ra. Trên Windows có thể dùng `npm.cmd` và `npx.cmd` nếu PowerShell chặn script của npm. Dùng `npm run build` rồi `npm run preview` để chạy bundle với cùng API demo.

Express 5 và Multer chạy phía máy chủ thông qua middleware của Vite. Frontend gửi HTTP thật đến `GET /api/posts` và `POST /api/posts`. Backend giữ tối đa 20 bài mới cùng ảnh của chúng trong bộ nhớ, bên cạnh dữ liệu mẫu. Khởi động lại server sẽ xóa các bài mới. Like và Save lưu trong từng thẻ bài viết cho phiên giao diện hiện tại.

Composer chấp nhận caption 1–500 ký tự sau khi bỏ khoảng trắng ở hai đầu và JPEG, PNG hoặc WebP tối đa 5 MiB. FormData gửi trường `caption` và trường `attachment` nếu có ảnh. Trình duyệt tự đặt Content-Type kèm boundary. Preview dùng URL tạm được thu hồi khi thay, xóa ảnh hoặc unmount. [MDN FormData](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) · [Multer](https://expressjs.com/en/resources/middleware/multer/).

Đây là backend demo cục bộ, không có cấu hình dịch vụ ngoài. Prompt A có schema Zod cho delta upsert/delete để chuẩn bị cho prompt sau. Luồng hiện tại cập nhật feed từ phản hồi khi đăng bài. Pusher chưa được tích hợp.

## Kiến trúc

```mermaid
flowchart LR
    U["User"] --> C["PostComposer"]
    C -->|"Validate caption and file"| S["Zod schemas"]
    C --> F["useFeed"]
    F --> A["postApi"]
    A -->|"GET or browser FormData POST"| B["Local Express / Multer API"]
    B -->|"In-memory posts and media"| A
    A -->|"Validate response"| S
    A -->|"Validated posts"| F
    F --> V["Feed / FeedStatus"]
    V -->|"key = post._id"| P["PostCard"]
```

## Kiểm chứng

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:browser
npm run build
```

Đặt `CAPTURE_SCREENSHOTS=true` khi chạy `npm run test:browser` để chụp lại ảnh bằng Chromium. Ảnh minh họa bài mẫu [library-study.webp](public/media/library-study.webp) được tạo bằng ImageGen tích hợp với prompt ảnh ngang bàn học nhóm trong thư viện đại học Đông Nam Á hiện đại, sách mở, ghế teal, ánh sáng qua cửa sổ, không có người hay nhãn hiệu.

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| `typecheck`, `lint`, `build` | Cả ba lệnh thoát với mã 0. |
| Vitest | 6/6 đạt. Kiểm tra post/delta schema, caption, attachment, FormData và phản hồi API lỗi. |
| Playwright Chromium | 6/6 đạt. Kiểm tra render ở 1440, 768 và 390 px, keyboard, preview, validation, đăng bài, giữ bản nháp khi lỗi, loading/empty/retry và state ổn định sau khi chèn bài mới. |
| HTTP multipart | POST từ trình duyệt có boundary và trả 201. Feed hiển thị caption đã trim. GET ảnh đã đăng trả lại đúng byte fixture. API trả 400 cho tệp có chữ ký không khớp MIME khai báo. |
| Vite preview | Phục vụ HTML của bundle và GET `/api/posts` trả 2 bài mẫu. |
| Dependency | `npm ls form-data --all` cho cây rỗng. |

Ảnh từ Chromium với API demo đang chạy. [Desktop](docs/screenshots/campus-feed.png) · [Mobile](docs/screenshots/campus-feed-mobile.png).
