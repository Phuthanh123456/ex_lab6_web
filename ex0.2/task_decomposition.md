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
