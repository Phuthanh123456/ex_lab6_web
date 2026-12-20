# Secure Media API

Exercise 1.2, Prompt A · Lab 6 Web Application Development · UIT. Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

Backend độc lập dùng Node.js 24, Express 5, Mongoose 8 và TypeScript strict. Firebase Admin xác minh ID token tại runtime. AWS SDK v3 ký URL PUT cho AWS S3 hoặc storage tương thích. Zod kiểm tra cấu hình và payload. [Sơ đồ kiến trúc Mermaid](docs/architecture.mmd).

## Chạy ứng dụng

Tại `ex1.2`, chạy `npm ci` và sao chép `.env.example` thành `.env`.

| Thành phần | Cấu hình |
| --- | --- |
| MongoDB | `MONGODB_URI` trỏ tới database riêng của Secure Media API. Để chạy local với cấu hình mẫu, dùng một MongoDB lắng nghe ở `127.0.0.1:27017`. |
| Auth Emulator | Dùng project `demo-secure-media`, cổng `9299` và `FIREBASE_AUTH_MODE=emulator`. Chạy `npm run auth:emulator` ở terminal riêng. |
| Firebase live | Đặt `FIREBASE_AUTH_MODE=live`, `FIREBASE_PROJECT_ID` và Firebase Application Default Credentials. Xóa `FIREBASE_AUTH_EMULATOR_HOST`. Chế độ production từ chối emulator. |
| Storage local | Khởi động RustFS hoặc dịch vụ tương thích ở loopback, tạo bucket `secure-media-local` bằng công cụ quản trị của dịch vụ, đặt `S3_ENDPOINT` và hai khóa local do bạn tạo. |
| AWS S3 | Điền `S3_REGION`, `S3_BUCKET` và dùng AWS credential provider chain nếu bỏ cặp khóa cấu hình riêng. Bỏ `S3_ENDPOINT` đối với endpoint AWS mặc định. |
| Cloudflare R2 | Điền `S3_REGION=auto`, bucket, HTTPS endpoint và S3 API credentials của tài khoản R2. |

Chạy `npm run dev` hoặc `npm run build` rồi `npm start`. API mặc định lắng nghe `http://127.0.0.1:4321`. Cấu hình local có thể dùng HTTP loopback. Endpoint tùy chỉnh ngoài loopback yêu cầu HTTPS. [Firebase ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens) · [Firebase Auth Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth) · [RustFS trên Windows](https://docs.rustfs.com/en/installation/windows).

## API

| Route | Hành vi |
| --- | --- |
| `GET /api/health` | Trả trạng thái tiến trình `200`. |
| `POST /api/uploads/presign` | Yêu cầu `Authorization: Bearer <Firebase ID token>`. Trả `201` cùng `uploadUrl`, `objectKey`, `expiresIn` và header bắt buộc. |
| `POST /api/uploads/avatar` | Cùng middleware Firebase. Trả `401` nếu thiếu/sai token và `501` sau khi xác thực. Prompt A chưa xử lý multipart. |

Payload JSON của signing API:

```json
{ "contentType": "image/png", "size": 68 }
```

Chấp nhận PNG, JPEG và WebP từ 1 byte đến 5 MiB. API từ chối trường bổ sung như `authorUid`, `objectKey` hoặc `expiresIn`. Key chứa namespace từ UID đã xác minh và UUID do server tạo. Namespace không phải cơ chế phân quyền.

Khi upload, caller gửi file làm body của PUT và giữ nguyên `Content-Type` do API trả về. SDK ký cả `content-type` và `content-length`, với TTL mặc định 120 giây và tối đa 300 giây. Trình duyệt tự tính `Content-Length` cho body file. Firebase token chỉ gửi tới application API. Phản hồi không chứa khóa bí mật của storage. URL ký chứa thông tin nhận diện credential theo giao thức, được xem như quyền PUT tạm thời. [AWS SDK v3 S3](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/javascript_s3_code_examples.html) · [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

Express 5 chuyển lỗi từ async handler đến middleware tập trung. Client nhận mã lỗi và thông báo JSON. Lỗi ngoài dự kiến được log bằng thông báo chung. [Express error handling](https://expressjs.com/en/guide/error-handling/).

## Post schema và index

Post dùng `strict: 'throw'`, có `authorUid`, `mediaUrl`, `caption` và `timestamps: true`. Media URL dùng HTTPS hoặc HTTP loopback cho local. Schema chỉ lưu metadata.

Index `posts_by_author_recent` có key `{ authorUid: 1, createdAt: -1 }`. Index hỗ trợ lấy bài của một tác giả theo thứ tự mới nhất, chẳng hạn:

```ts
Post.find({ authorUid }).sort({ createdAt: -1 }).limit(20)
```

`authorUid` là khóa đứng đầu nên MongoDB có thể lọc theo giá trị của tác giả trước khi đọc thứ tự `createdAt` từ index. Truy vấn xếp hạng toàn bộ feed chỉ theo `createdAt` cần đánh giá index riêng. [Mongoose schemas](https://mongoosejs.com/docs/8.x/docs/guide.html) · [MongoDB compound indexes](https://www.mongodb.com/docs/manual/core/indexes/index-types/index-compound/).

## Kiểm chứng

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Để chạy `npm run test:local`, bật Firebase Auth Emulator và S3-compatible storage loopback, sau đó dùng cặp khóa local trong `.env`. Suite dùng MongoDB 8 cục bộ qua mongodb-memory-server, tạo một tài khoản và bucket fixture riêng, PUT ảnh qua URL đã ký, kiểm tra HEAD và dọn bucket. Lần đầu MongoDB binary có thể được tải về. Suite chỉ chấp nhận endpoint storage và Firebase emulator loopback.

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Typecheck, lint, build | Cả ba lệnh thoát với mã 0. |
| Vitest và Supertest | 15/15 đạt. Gồm auth, metadata sai, TTL tối đa 300 giây, header đã ký, schema, index và lỗi async chuyển tới error middleware tập trung. |
| Tích hợp local | 1/1 đạt với Firebase Auth Emulator, MongoDB 8.0.17 và RustFS 1.1.0 native trên Windows. Endpoint signing trả 401 khi thiếu/sai token và 201 khi token hợp lệ. Avatar xác thực trả 501. PUT bằng URL thật trả 200, HEAD xác nhận đúng MIME và số byte. |
| Index thực tế | MongoDB tạo `posts_by_author_recent`. Test truy vấn theo author với `hint` ghi nhận index scan và không có blocking `SORT`. Test này xác nhận index hỗ trợ mẫu truy vấn, không đo hiệu năng cho mọi dữ liệu. |
| Phạm vi multipart | `npm ls multer --all` cho cây rỗng. |

Firebase, AWS S3 và R2 live chưa được kiểm thử. Không tạo tài nguyên cloud.

`npm audit` báo hai mục critical liên quan Mongoose 8.24.15 và MongoDB driver 6.20.0. Bản sửa tự động npm đề xuất yêu cầu Mongoose 9. Exercise giữ Mongoose 8 theo yêu cầu và dùng URI loopback `mongodb://` trong kiểm thử. [MongoDB SRV advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) · [MongoDB timeout advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm) · [MongoDB OIDC advisory](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).
