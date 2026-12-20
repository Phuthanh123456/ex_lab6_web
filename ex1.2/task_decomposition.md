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
