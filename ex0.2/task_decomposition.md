# WBS — Exercise 0.2, Prompt A

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FA01 | Nền tảng React/Vite | `package*.json`, `tsconfig.json`, `index.html`, `vite.config.ts`, `src/main.tsx` | — | Mount React 19 trong StrictMode, TS strict, lint và build | Chạy typecheck, lint và build |
| FA02 | Contracts và API | `src/features/feed/postTypes.ts`, `postSchema.ts`, `postApi.ts`, `server/demoApi.ts` | FA01 | Zod kiểm tra API và delta, multipart HTTP thật với giới hạn attachment | Kiểm tra schema và request browser |
| FA03 | Feed và trạng thái | `Feed.tsx`, `PostCard.tsx`, `FeedStatus.tsx`, `useFeed.ts` | FA02 | Render theo ID, giữ state khi thêm post, loading/empty/error/retry | Kiểm thử UI và reconciliation |
| FA04 | Composer và giao diện | `PostComposer.tsx`, `src/App.tsx`, `src/styles.css`, `public/` | FA02–FA03 | Chọn, preview, bỏ ảnh, phản hồi submit, layout responsive | Kiểm thử keyboard/mobile và request hợp lệ, không hợp lệ |
| FA05 | Kiểm thử | `src/**/*.test.ts`, `tests/`, `playwright.config.ts` | FA01–FA04 | Test render, FormData, attachment, submit, lỗi và keys | Chạy Vitest và Playwright |
| FA06 | Bàn giao | `README.md`, `project_rules.md`, `task_decomposition.md`, `docs/` | FA01–FA05 | Hướng dẫn, Mermaid, bằng chứng runtime và commit trong phạm vi | Rà soát tài liệu, ảnh và staging |

## Trạng thái đã kiểm chứng

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| FA01 | Hoàn thành | React 19 mount trong Chromium. Typecheck strict, lint và build đều đạt. |
| FA02 | Hoàn thành | Vitest xác thực API và delta. Chromium gửi multipart với boundary tự tạo, nhận 201 và đọc lại ảnh đúng byte. API từ chối attachment có MIME và chữ ký không khớp. Không có dependency Node `form-data`. |
| FA03 | Hoàn thành | Playwright xác nhận render dữ liệu mẫu, loading, empty, error/retry. Sau khi thêm bài đầu feed, Like/Save vẫn gắn đúng bài cũ. |
| FA04 | Hoàn thành | Playwright kiểm tra preview, dữ liệu sai, lỗi submit và phục hồi bản nháp, thao tác Space và không tràn ngang ở 1440/768/390 px. |
| FA05 | Hoàn thành | Vitest 6/6 và Playwright 6/6 đạt. |
| FA06 | Hoàn thành | README có Mermaid, hướng dẫn, kết quả runtime và 2 ảnh thật. Vite preview phục vụ bundle và API demo. |

## Prompt B

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| FB01 | Transport và cấu hình | `.env.example`, `src/features/feed/postRealtime.ts`, `server/postEvents.ts`, `vite.config.ts` | FA02 | Có chế độ Pusher và SSE, cleanup đúng thứ tự, secret chỉ ở server | Kiểm thử SDK mock và hai phiên browser |
| FB02 | Delta merge và race | `src/features/feed/feedSync.ts`, `useFeed.ts` | FB01 | Validate, insert/update/delete/dedupe, sort và replay trước snapshot | Vitest và Playwright |
| FB03 | Demo tích hợp | `server/demoApi.ts`, `src/features/feed/postApi.ts`, `tests/feed.spec.ts` | FB01–FB02 | Multipart tạo bài và đẩy delta sang phiên khác không GET lại | Chromium, console, keyboard và mobile |
| FB04 | Bàn giao | `README.md`, `docs/`, `task_decomposition.md` | FB01–FB03 | Mermaid, ảnh runtime, kết quả kiểm tra và commit atomic | Rà soát bằng chứng và staging |

### Trạng thái đã kiểm chứng

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| FB01 | Hoàn thành | SDK mock xác nhận đăng ký và thứ tự `unbind_all → unsubscribe → disconnect`. StrictMode chỉ giữ subscription hiện tại. Hai phiên Chromium dùng SSE thật cục bộ. Pusher live chưa xác minh do thiếu cấu hình. |
| FB02 | Hoàn thành | 10 test Vitest đạt. Delta được áp dụng sau snapshot đang chờ, update/delete đúng ID, duplicate giữ một bản ghi và payload lỗi bị bỏ qua. Chromium xác nhận không GET lại khi nhận delta. |
| FB03 | Hoàn thành | 8 test Chromium đạt. Native multipart vẫn trả 201 và ảnh đọc lại đúng byte. Hai phiên nhận delta, kiểm tra keyboard, mobile và không ghi nhận lỗi console ở các luồng chính thành công. |
| FB04 | Hoàn thành | `docs/architecture.mmd`, README, 6 ảnh Prompt B và kết quả typecheck, lint, build. |
