# WBS — Exercise 1.1, Prompt A

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| MA01 | Dựng client/server | `package*.json`, `client/`, `server/package.json`, `server/tsconfig*.json` | — | Client React 19/Vite mount; server Express 5/Mongoose 8, ESM và TS strict | Typecheck, lint, build và smoke test |
| MA02 | Cấu hình runtime và model | `server/src/config/`, `server/src/models/`, `server/.env.example` | MA01 | MongoDB cấu hình qua môi trường; upload grant và post chỉ lưu metadata | Kiểm thử cấu hình, validation model và TTL index |
| MA03 | Firebase authentication | `server/src/config/firebase.ts`, `server/src/middleware/verifyFirebaseToken.ts`, `server/src/app.ts`, `server/src/index.ts` | MA02 | Bearer token được Admin SDK xác minh tại entrypoint; 401 khi thiếu hoặc sai | Test HTTP và Auth Emulator |
| MA04 | Presigned upload | `server/src/routes/`, `server/src/services/` | MA02–MA03 | Validate MIME/size, ký URL PUT ngắn hạn với header bắt buộc và lưu grant đúng UID | Test URL do SDK tạo, owner, thời hạn và lưu grant |
| MA05 | Local integration | `compose.yaml`, `firebase.json`, `server/tests/`, `server/scripts/` | MA03–MA04 | Có hướng dẫn local MongoDB, Auth Emulator và storage S3-compatible | Chạy kiểm thử khả dụng; ghi rõ môi trường |
| MA06 | Bàn giao | `README.md`, `docs/`, `task_decomposition.md` | MA01–MA05 | Hướng dẫn, Mermaid, bằng chứng và atomic commit | Rà soát tài liệu, phiên bản, staging |

## Trạng thái đã kiểm chứng

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| MA01 | Hoàn thành | Backend typecheck, lint và build đạt. Client strict typecheck, build và mở trên Chromium đạt. |
| MA02 | Hoàn thành | Test model từ chối binary field, kiểm tra immutable key và TTL. MongoDB 8.0.17 thực tế có index hết hạn. |
| MA03 | Hoàn thành | API thực tế trả 401 khi thiếu/sai token. Token do Firebase Auth Emulator cấp được Firebase Admin xác minh trong bootstrap. |
| MA04 | Hoàn thành | 11/11 test đạt. URL AWS SDK ký có TTL 120 giây và ràng buộc MIME, kích thước, điều kiện ghi. Grant giữ UID Firebase khi request gửi authorUid khác. |
| MA05 | Hoàn thành | 1/1 test tích hợp local đạt. RustFS 1.1.0 native trả 200 cho PUT, HEAD xác nhận metadata và PUT lặp trả 412. Compose config hợp lệ. Dịch vụ cloud live chưa được kiểm thử. |
| MA06 | Hoàn thành | README có hướng dẫn và kết quả, ảnh Chromium và Mermaid đã được lưu. Audit dependency Mongoose 8 được ghi rõ. |
