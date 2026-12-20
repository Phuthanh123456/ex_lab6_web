# Campus Social Feed

Exercise 0.2 của Lab 6 Web Application Development (UIT). Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364. Prompt A triển khai feed và upload multipart. Prompt B bổ sung đồng bộ delta realtime.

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

### Chọn transport realtime

**Local mặc định.** Để `VITE_REALTIME_MODE=local` hoặc chạy app khi chưa tạo tệp môi trường. Hai cửa sổ/tab cùng ứng dụng sẽ nhận sự kiện mô phỏng từ `GET /api/events` qua SSE khi một cửa sổ đăng bài. Adapter dùng chung schema và reducer với chế độ Pusher.

**Pusher Channels.** Sao chép `.env.example` thành `.env.local`. Đặt `VITE_REALTIME_MODE=pusher`. Điền public key, cluster, tên public channel, hai tên event và các giá trị server-only `PUSHER_APP_ID` và `PUSHER_SECRET` từ cùng ứng dụng Pusher đã có. Khởi động lại Vite và mở hai phiên trình duyệt truy cập cùng backend demo. Đăng dữ liệu giả từ một phiên và kiểm tra phiên còn lại cập nhật trước khi reload. Public channel dành cho dữ liệu demo. Không đưa secret vào biến `VITE_*`. [Pusher Channels JS](https://github.com/pusher/pusher-js) · [Pusher Channels Node](https://github.com/pusher/pusher-http-node).

`VITE_API_BASE_URL` mặc định là `/api`. Nếu dùng API được chạy riêng, điền URL gốc của API đó và cấu hình CORS cho origin frontend. API cần trả đúng hợp đồng post; publisher và subscriber phải dùng cùng channel và tên sự kiện. Media URL bắt đầu bằng `/` được giải theo origin API khi dùng URL API tuyệt đối.

Realtime dùng envelope `{ type: "post.upserted", post }` cho insert/update và `{ type: "post.deleted", _id }` cho delete. Composer hiện xuất bản upsert khi tạo bài. Trường `post._id` được dùng để ghi đè đúng bản ghi và làm React key.

## Kiến trúc

Xem [sơ đồ Mermaid cập nhật](docs/architecture.mmd). Feed đăng ký listener trước rồi lấy snapshot khi transport sẵn sàng. Nếu kết nối chậm, snapshot vẫn được tải sau 1,5 giây. Delta đến khi GET đang chờ được giữ theo ID và áp dụng lên snapshot. Reducer giữ mỗi ID một lần, sắp xếp theo thời gian tạo giảm dần và dùng ID khi thời gian bằng nhau. Phản hồi tạo bài cập nhật phiên gửi nếu delta cùng ID chưa được xử lý.

Event không kích hoạt GET lại; nút **Try again** phục hồi lỗi tải. Khi unmount, feed hủy request, tháo listener, unsubscribe và disconnect Pusher do hook sở hữu. SSE đóng EventSource và backend bỏ kết nối đã đóng. Các sự kiện bị lỡ trong thời gian mất kết nối không có cơ chế phát lại trong demo. Reload lấy snapshot mới.

### Sơ đồ nền tảng Prompt A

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

Để chụp lại ảnh Prompt B, đặt `CAPTURE_SCREENSHOTS=true` rồi chạy `npm run test:browser -- --grep "renders the seed posts|two browser sessions"` trên server test mới. Ảnh minh họa bài mẫu [library-study.webp](public/media/library-study.webp) được tạo bằng ImageGen tích hợp với prompt ảnh ngang bàn học nhóm trong thư viện đại học Đông Nam Á hiện đại, sách mở, ghế teal, ánh sáng qua cửa sổ, không có người hay nhãn hiệu.

### Kết quả Prompt A

| Kiểm tra | Kết quả |
| --- | --- |
| `typecheck`, `lint`, `build` | Cả ba lệnh thoát với mã 0. |
| Vitest | 6/6 đạt. Kiểm tra post/delta schema, caption, attachment, FormData và phản hồi API lỗi. |
| Playwright Chromium | 6/6 đạt. Kiểm tra render ở 1440, 768 và 390 px, keyboard, preview, validation, đăng bài, giữ bản nháp khi lỗi, loading/empty/retry và state ổn định sau khi chèn bài mới. |
| HTTP multipart | POST từ trình duyệt có boundary và trả 201. Feed hiển thị caption đã trim. GET ảnh đã đăng trả lại đúng byte fixture. API trả 400 cho tệp có chữ ký không khớp MIME khai báo. |
| Vite preview | Phục vụ HTML của bundle và GET `/api/posts` trả 2 bài mẫu. |
| Dependency | `npm ls form-data --all` cho cây rỗng. |

Ảnh từ Chromium với API demo đang chạy. [Desktop](docs/screenshots/campus-feed.png) · [Mobile](docs/screenshots/campus-feed-mobile.png).

### Kết quả Prompt B

| Kiểm tra | Kết quả |
| --- | --- |
| Typecheck, lint và build | Cả ba lệnh thoát với mã 0. |
| Vitest | 10/10 đạt. Bao gồm insert, update, delete, deduplicate, race với snapshot, validate envelope, SDK cleanup qua mock và StrictMode. |
| Playwright Chromium | 8/8 đạt. Bao gồm multipart thật, keyboard, mobile, console và hai phiên độc lập với SSE cục bộ. Phiên xem chỉ gửi một GET và nhận bài mới theo delta. |
| Race và payload lỗi | Chromium giữ được post đến trong lúc GET đang chờ. Sự kiện mô phỏng sửa bài có sẵn, gửi trùng và gửi sai schema vẫn giữ đúng một thẻ và không phát sinh GET mới. |
| Cấu hình và dependency | Build kiểm tra với giá trị mẫu trong `PUSHER_SECRET` xác nhận giá trị đó không xuất hiện trong `dist/`. `npm audit` báo 0 lỗ hổng tại thời điểm chạy. |
| Pusher live | Chưa xác minh vì workspace chưa có cấu hình. Kiểm thử Pusher SDK dùng mock. Kiểm thử hai phiên dùng SSE cục bộ. |

Ảnh thực tế từ các phiên Chromium. Trường hợp sửa bài dùng payload mô phỏng đưa qua handler EventSource của phiên xem.

- [Feed ban đầu](docs/screenshots/prompt-b-initial-feed.jpg) và [giao diện mobile](docs/screenshots/prompt-b-mobile.jpg).
- [Composer có ảnh preview](docs/screenshots/prompt-b-attachment-preview.jpg) và [bài mới ở phiên gửi](docs/screenshots/prompt-b-new-post.jpg).
- [Bài xuất hiện ở phiên xem qua SSE](docs/screenshots/prompt-b-realtime-viewer.jpg) và [cập nhật bài có sẵn bằng delta mô phỏng](docs/screenshots/prompt-b-realtime-edit-simulation.jpg).
