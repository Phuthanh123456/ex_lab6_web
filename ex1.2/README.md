# Secure Media API

Exercise 1.2 · Lab 6 Web Application Development · UIT. Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364. Prompt A triển khai signing, Prompt B thêm avatar ingestion.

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
| `POST /api/avatar` | Kiểm tra Firebase Bearer trước khi đọc multipart. Nhận một file field `avatar` và trả `201` với `objectKey`, `contentType` và `size` của ảnh đã lưu. |

Payload JSON của signing API:

```json
{ "contentType": "image/png", "size": 68 }
```

Chấp nhận PNG, JPEG và WebP từ 1 byte đến 5 MiB. API từ chối trường bổ sung như `authorUid`, `objectKey` hoặc `expiresIn`. Key chứa namespace từ UID đã xác minh và UUID do server tạo. Namespace không phải cơ chế phân quyền.

Khi upload, caller gửi file làm body của PUT và giữ nguyên `Content-Type` do API trả về. SDK ký cả `content-type` và `content-length`, với TTL mặc định 120 giây và tối đa 300 giây. Trình duyệt tự tính `Content-Length` cho body file. Firebase token chỉ gửi tới application API. Phản hồi không chứa khóa bí mật của storage. URL ký chứa thông tin nhận diện credential theo giao thức, được xem như quyền PUT tạm thời. [AWS SDK v3 S3](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/javascript_s3_code_examples.html) · [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

Express 5 chuyển lỗi từ async handler đến middleware tập trung. Client nhận mã lỗi và thông báo JSON. Lỗi ngoài dự kiến được log bằng thông báo chung. [Express error handling](https://expressjs.com/en/guide/error-handling/).

### Avatar multipart

Multer `memoryStorage` đặt `fileSize = 5 × 1024 × 1024`, `files = 1`, `fields = 0`, `parts = 2`. Endpoint chỉ nhận field `avatar`; field văn bản và file bổ sung bị từ chối. Filter MIME đồng bộ chấp nhận JPEG, PNG hoặc WebP. Server đối chiếu chữ ký nhị phân với MIME khai báo, giải mã bằng Sharp với ngưỡng 16.777.216 pixel, rồi mã hóa lại ảnh tĩnh ở cùng định dạng để lưu vào S3. Phần mở rộng do server quyết định từ format đã kiểm tra. Client nhận kích thước của ảnh đã mã hóa. [Multer API](https://expressjs.com/en/resources/middleware/multer/) · [Sharp input options](https://sharp.pixelplumbing.com/api-constructor/).

| HTTP | Code | Trường hợp |
| --- | --- | --- |
| 400 | `MISSING_FILE` | Form hợp lệ nhưng thiếu file avatar. |
| 400 | `MALFORMED_MULTIPART` | Request thiếu multipart hợp lệ hoặc parser không đọc được form. |
| 400 | `UNEXPECTED_FIELD`, `TOO_MANY_FILES`, `TOO_MANY_PARTS` | Sai tên field, có text field hoặc vượt giới hạn số lượng. |
| 401 | `TOKEN_REQUIRED`, `TOKEN_INVALID` | Thiếu hoặc sai Firebase Bearer token. |
| 413 | `FILE_TOO_LARGE` | Chạm giới hạn parser hoặc ảnh mã hóa vượt 5 MiB. |
| 415 | `INVALID_MIME`, `INVALID_MAGIC_BYTES` | MIME không nằm trong allowlist hoặc không khớp chữ ký file. |
| 422 | `INVALID_IMAGE` | Ảnh có chữ ký phù hợp nhưng không giải mã được hoặc vượt giới hạn pixel. |
| 502 | `STORAGE_FAILURE` | Storage không hoàn thành upload. |

### Phiên bản và audit

`npm view multer@2.5.0 version engines` xác nhận bản `2.5.0` có trên registry và tương thích với Node.js 24. `npm ls` xác nhận runtime `multer@2.5.0` và bộ giải mã `sharp@0.35.6`. [GHSA-qvfw-j98x-7q72](https://github.com/advisories/GHSA-qvfw-j98x-7q72) ghi nhận vấn đề giới hạn kích thước với `fileFilter` bất đồng bộ, ảnh hưởng Multer dưới `2.3.0`. [Release Multer 2.5.0](https://github.com/expressjs/multer/releases/tag/v2.5.0).

`npm audit` báo hai mục critical liên quan Mongoose và MongoDB driver. Mongoose `8.24.15` là bản 8.x mới nhất tìm được và khai báo `mongodb ~6.20.0`. Driver `6.22.0` có bản vá cho advisory timeout nhưng nằm ngoài range đó. Các bản vá SRV và OIDC được công bố ở nhánh 7.x. Chưa tìm được bản vá đầy đủ trong range của Mongoose 8, nên giữ nguyên driver theo package và không chạy fix cưỡng chế. Kiểm thử local dùng `mongodb://`, không bật MongoDB OIDC hay `timeoutMS`. [SRV advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) · [Timeout advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm) · [OIDC advisory](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).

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

Để chạy `npm run test:local`, bật Firebase Auth Emulator và S3-compatible storage loopback, sau đó dùng cặp khóa local trong `.env`. Suite gọi API thật, dùng MongoDB 8 cục bộ qua mongodb-memory-server, tạo tài khoản và bucket fixture riêng, kiểm tra avatar qua HEAD, PUT theo URL đã ký và dọn bucket. Lần đầu MongoDB binary có thể được tải về. Đặt `AVATAR_EVIDENCE_PATH=docs/avatar-verification.json` để ghi lại các phản hồi đã lược bỏ định danh object. Suite chỉ chấp nhận endpoint storage và Firebase emulator loopback.

### Kết quả Prompt B

| Kiểm tra | Kết quả |
| --- | --- |
| Typecheck, lint, build | Cả ba lệnh thoát với mã 0. |
| Vitest và Supertest | 28/28 đạt. Bao gồm JPEG/PNG/WebP, quá cỡ, MIME sai, chữ ký sai, ảnh cắt cụt, thiếu file, multipart sai, field sai, auth và lỗi storage. Bộ kiểm thử signing xác nhận TTL tối đa 300 giây và các header đã ký. |
| Tích hợp local | 1/1 đạt với Firebase Auth Emulator, MongoDB 8.0.17 và RustFS 1.1.0 native trên Windows. Avatar hợp lệ trả 201 và HEAD khớp MIME/số byte. Thiếu auth trả 401, sai ảnh trả 415 và quá cỡ trả 413. PUT bằng URL signing trả 200. |
| Index thực tế | MongoDB tạo `posts_by_author_recent`. Test truy vấn theo author với `hint` ghi nhận index scan và không có blocking `SORT`. Test này xác nhận index hỗ trợ mẫu truy vấn, không đo hiệu năng cho mọi dữ liệu. |

Firebase, AWS S3 và R2 live chưa được kiểm thử. [Phản hồi API và bằng chứng storage từ lần chạy local](docs/avatar-verification.json) · [Tổng hợp từ báo cáo JSON của Vitest](docs/test-results.json).
