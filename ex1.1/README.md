# Campus Media Studio

Exercise 1.1, Prompt A của Lab 6 Web Application Development (UIT). Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

`client/` là nền tảng React 19/Vite/TypeScript. `server/` cung cấp API Express 5, Mongoose 8, Firebase Admin và AWS SDK v3. Giao diện upload và API xác nhận media để tạo bài thuộc prompt sau. [Sơ đồ Mermaid](docs/architecture.mmd).

## Chạy cục bộ

Dùng Node.js 24. Tại `ex1.1`, chạy `npm ci`. Sao chép `server/.env.example` thành `server/.env`, sau đó đặt cặp `S3_ACCESS_KEY_ID` và `S3_SECRET_ACCESS_KEY` ngẫu nhiên cho môi trường local. Hai giá trị này cũng được dùng để khởi động RustFS.

```sh
docker compose --env-file server/.env up -d
npm run storage:init-local -w server
```

MongoDB và RustFS trong Compose chỉ bind cổng về loopback. Dùng các terminal riêng để chạy:

```sh
npm run auth:emulator
npm run dev:server
npm run dev:client
```

API mặc định ở `http://127.0.0.1:4311`. Auth Emulator ở `127.0.0.1:9199` với project `demo-campus-media`. Mở URL do Vite in ra để xem client scaffold. Trên PowerShell có thể dùng `npm.cmd` khi execution policy chặn script npm.

Có thể dùng MongoDB và S3-compatible storage đã chạy trên localhost thay cho Compose, rồi điền endpoint tương ứng vào `.env`. Trên Windows, RustFS có bản standalone. [RustFS trên Windows](https://docs.rustfs.com/en/installation/windows).

## Cấu hình AWS S3, Cloudflare R2 và Firebase live

| Thành phần | Cấu hình server |
| --- | --- |
| MongoDB | `MONGODB_URI` trỏ đến database của dự án. |
| AWS S3 | `S3_BUCKET`, `S3_REGION`. Bỏ `S3_ENDPOINT` và cặp khóa riêng của ứng dụng nếu dùng AWS credential provider chain. |
| Cloudflare R2 | `S3_BUCKET`, `S3_REGION=auto`, `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com` và cặp S3 API credentials của bucket. |
| Firebase live | Đặt `FIREBASE_AUTH_MODE=live` và `FIREBASE_PROJECT_ID`, xóa biến `FIREBASE_AUTH_EMULATOR_HOST`, dùng Firebase Application Default Credentials. |

Cấu hình thật chỉ nằm phía server. Server từ chối bật Auth Emulator trong `NODE_ENV=production`. Khi triển khai direct upload trên trình duyệt, cấu hình CORS của bucket cho origin frontend và cho phép PUT với `Content-Type` và `If-None-Match`. [Firebase xác minh ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens) · [Auth Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth) · [AWS SDK v3](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/javascript_s3_code_examples.html) · [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

## API

`POST /api/uploads/presign` nhận Bearer Firebase ID token và JSON.

```json
{ "mimeType": "image/png", "size": 2048 }
```

API nhận JPEG, PNG và WebP từ 1 byte đến 5 MiB. Token thiếu hoặc sai trả `401`. MIME hoặc size không hợp lệ trả `400`. Server lấy owner UID từ Firebase token đã xác minh và bỏ qua trường ngoài hợp đồng như `authorUid` hoặc `objectKey`.

`201 Created` trả `uploadId`, `uploadUrl`, `expiresAt` và `headers`. Gửi PUT trực tiếp với bytes ảnh làm body và các header được trả về. Browser tự tạo `Content-Length` theo kích thước body. URL ràng buộc MIME, số byte khai báo và `If-None-Match: *`. Header điều kiện ngăn ghi đè object đã tồn tại ở key đó. [Browser request headers](https://developer.mozilla.org/en-US/docs/Glossary/Forbidden_request_header) · [AWS conditional writes](https://docs.aws.amazon.com/us_en/AmazonS3/latest/userguide/conditional-writes.html) · [R2 conditional operations](https://developers.cloudflare.com/r2/api/s3/conditional-operations/).

Thời hạn mặc định là 120 giây, cấu hình tối đa 300 giây. MongoDB có TTL index cho grant hết hạn, còn storage đánh giá hạn theo URL. Collection `Post` lưu author UID, upload ID, media key, caption và timestamps. Byte ảnh không đi qua API Express. MIME là giá trị khai báo đã được ký, chưa kiểm tra nội dung ảnh hoặc xác nhận một upload hoàn tất.

## Kiểm chứng

```sh
npm run typecheck -w server
npm run lint -w server
npm test -w server
npm run build
```

Chạy `npm run test:integration -w server` khi Auth Emulator đang chạy. Đặt `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9199` trong môi trường hoặc trong `server/.env`. Suite dùng MongoDB 8 chạy cục bộ bằng mongodb-memory-server và SDK thật để ký URL. Lần đầu có thể tải MongoDB binary. Đặt thêm `LOCAL_STORAGE_PUT=true` cùng cấu hình storage loopback để suite tạo bucket fixture riêng, thực hiện PUT, xác minh metadata qua HEAD và kiểm tra lần PUT thứ hai bị từ chối. Sau khi chạy, suite dọn bucket fixture và tiến trình MongoDB.

Client đã được mở từ bản build trên Chromium. [Ảnh client scaffold](docs/client-scaffold.png).

| Kiểm tra đã chạy | Kết quả |
| --- | --- |
| Backend typecheck, lint và build | Đạt. Client strict typecheck và Vite build cũng đạt. |
| Kiểm thử tự động | 11/11 đạt. Gồm header thiếu/sai, token sai, MIME/size sai, URL AWS SDK ký, ràng buộc header, owner và thời hạn. |
| Tích hợp local | 1/1 đạt với Firebase Auth Emulator, MongoDB 8.0.17 và RustFS 1.1.0 chạy native trên Windows. API trả 401 cho token thiếu/sai và 201 cho token hợp lệ. Grant trong MongoDB lưu UID đã xác minh và có TTL index. PUT trực tiếp trả 200, HEAD xác nhận MIME và số byte, PUT lặp trả 412. |
| Docker Compose | `docker compose --env-file server/.env.example config --quiet` đạt. Docker daemon chưa chạy nên kiểm thử tích hợp dùng tiến trình native. |

AWS S3, Cloudflare R2 và Firebase live chưa được kiểm thử. Không tạo tài nguyên cloud.

`npm audit` báo hai mục critical trong cây phụ thuộc Mongoose 8.24.15 / MongoDB driver 6.20.0. Bản sửa tự động được npm đề xuất chuyển sang Mongoose 9. Exercise giữ Mongoose 8 theo yêu cầu. Kiểm thử tại đây dùng MongoDB loopback với URI `mongodb://`. [Advisory MongoDB SRV](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) · [Advisory timeout](https://github.com/advisories/GHSA-77w5-j825-v4qm) · [Advisory OIDC](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).
