# WBS — Exercise 1.2, Prompt A

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| SA01 | Nền tảng Express và TypeScript | `package.json`, `tsconfig*.json`, `eslint.config.js`, `src/app.ts`, `src/middleware/errorHandler.ts` | — | ESM, strict, async và lỗi tập trung | Typecheck, lint, build và test lỗi async |
| SA02 | Firebase auth | `src/config/`, `src/middleware/auth.ts`, `src/index.ts`, `src/runtime.ts` | SA01 | Runtime dùng Firebase Admin thực, signing và avatar đều yêu cầu Bearer | HTTP tests và Firebase Auth Emulator |
| SA03 | Post schema và index | `src/models/post.ts`, `tests/post.test.ts` | SA01 | Strict, timestamps và index theo author/createdAt | Test schema và kiểm tra index trong MongoDB |
| SA04 | Presign PUT | `src/media/`, `tests/api.test.ts` | SA01–SA02 | MIME và size hợp lệ, key do server cấp, TTL ≤ 300 giây, ký Content-Type | SDK test và PUT vào storage local |
| SA05 | Local integration và bàn giao | `.env.example`, `firebase.json`, `tests/local.integration.test.ts`, `README.md`, `docs/` | SA02–SA04 | Có hướng dẫn, Mermaid, kết quả thực tế và atomic commit | Auth Emulator, MongoDB 8, RustFS và rà soát staging |

## Kết quả kiểm chứng

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| SA01 | Hoàn thành | Typecheck strict, lint và build đạt. Supertest xác nhận lỗi async được chuyển vào middleware tập trung và phản hồi không lộ lỗi SDK. |
| SA02 | Hoàn thành | Runtime xác minh token Firebase Auth Emulator. Signing trả 401 khi thiếu/sai token. Avatar có auth guard và trả 501 sau xác thực. |
| SA03 | Hoàn thành | Test xác minh schema strict, timestamps, validation và compound index. MongoDB 8.0.17 thực tế tạo index và dùng index khi query author có sort thời gian. |
| SA04 | Hoàn thành | SDK test xác nhận signed `content-type`, `content-length` và TTL tối đa 300 giây. RustFS trả 200 cho PUT theo URL và HEAD khớp MIME, số byte. |
| SA05 | Hoàn thành | 15/15 unit/HTTP và 1/1 integration đạt. README có kết quả runtime, giới hạn live, cấu hình mẫu và sơ đồ Mermaid. |

## Prompt B

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| SB01 | Xác minh dependency | `package.json`, `package-lock.json`, `README.md` | SA01 | Multer 2.5 đã được xác minh với registry và advisory, kiểm tra audit và bản vá driver tương thích | npm view, npm ls, npm audit và advisory |
| SB02 | Avatar ingestion | `src/media/avatar.ts`, `src/media/images.ts`, `src/app.ts`, `src/runtime.ts` | SA02, SB01 | Auth trước parser, giới hạn multipart, MIME + magic bytes + decode, lưu storage | Supertest và PUT/HEAD cục bộ |
| SB03 | Phân loại lỗi | `src/middleware/errorHandler.ts`, `tests/avatar.test.ts` | SB02 | Phân loại missing, oversized, malformed, MIME, binary, field, auth và storage | Test HTTP từng code |
| SB04 | Kiểm chứng và bàn giao | `tests/`, `README.md`, `docs/`, `task_decomposition.md` | SB01–SB03 | Suite passing, thực thi local, Mermaid, audit limits và atomic commit | Rà soát kết quả và staging |

### Kết quả Prompt B

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| SB01 | Hoàn thành | npm registry, release và cây cài đặt xác nhận Multer 2.5.0, cao hơn security floor 2.3.0. Audit chỉ ra hai mục critical còn lại trong cây MongoDB/Mongoose. Chưa có bản vá đầy đủ trong range driver của Mongoose 8.24.15. |
| SB02 | Hoàn thành | JPEG/PNG/WebP chuẩn đều giải mã và lưu được. API local dùng Auth Emulator, Multer và Sharp, sau đó lưu ảnh vào RustFS. HEAD khớp MIME và số byte đã lưu. |
| SB03 | Hoàn thành | Supertest kiểm tra status/code cho missing file, invalid MIME/signature, ảnh cắt cụt, multipart sai, field sai, quá cỡ, auth và storage failure. Lỗi SDK không lộ chi tiết ra response. |
| SB04 | Hoàn thành | Typecheck, lint và build đạt. 28/28 test unit/HTTP và 1/1 integration đạt. JSON bằng chứng, README và Mermaid cập nhật. |
