# WBS — Exercise 3.1

| ID | Công việc | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| QA31-01 | Hướng dẫn repository và scope | `../AGENTS.md`, `AGENTS.md`, `project_rules.md` | — | Đủ thao tác, quy tắc ưu tiên và ranh giới | Đối chiếu yêu cầu |
| QA31-02 | Khởi tạo frontend | `package.json`, lockfile, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `index.html`, `src/main.tsx` | QA31-01 | React 19, Vite, TS strict và lint hoạt động | Typecheck, lint, build |
| QA31-03 | Domain quản lý task | `src/tasks.ts`, `tests/tasks.test.ts` | QA31-02 | Thêm, đổi trạng thái, xóa, lọc và thống kê | Vitest |
| QA31-04 | Dashboard responsive | `src/App.tsx`, `src/styles.css` | QA31-03 | Form, lỗi inline, trạng thái trống, điều khiển bàn phím và thống kê | Browser smoke |
| QA31-05 | Bàn giao | `README.md`, `docs/`, WBS | QA31-01–QA31-04 | Hướng dẫn chạy, kiến trúc và bằng chứng thật | Kiểm tra tài liệu và staged diff |

## Kết quả Prompt A

- **QA31-01 đạt.** Đã đối chiếu hai tệp `AGENTS.md` với yêu cầu về thiết lập, phạm vi sửa tệp, thứ tự ưu tiên, Git và kiểm chứng.
- **QA31-02 đạt.** `npm run typecheck`, `npm run lint` và `npm run build` thoát mã 0 trên Node.js 24.13.1. Build dùng Vite 8.4.4.
- **QA31-03 đạt.** `npm test` chạy thành công 8/8 tests với Vitest 5.1.2.
- **QA31-04 đạt.** Chrome chạy bản production preview ở 1440 × 900 và 390 × 900. Đã xác nhận validation, phím Tab, Enter, Space và phím mũi tên, chuyển focus, thống kê và empty state. [Bằng chứng browser smoke](docs/browser-smoke.json).
- **QA31-05 đạt.** README có lệnh cài đặt và kiểm chứng, kèm liên kết WBS và Mermaid. Đã kiểm tra staged diff bằng `git diff --cached --check`.

## Prompt B

| ID | Công việc | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| QA31-06 | Playwright Chromium | `package.json`, lockfile, `playwright.config.ts`, `vitest.config.ts`, `tsconfig.json` | QA31-05 | Hai project headless, Vitest chỉ thu thập unit tests | Kiểm tra cấu hình và chạy hai test runner |
| QA31-07 | Kịch bản E2E | `e2e/tasks.spec.ts`, `e2e/tasks.mobile.spec.ts` | QA31-06 | CRUD, filter, validation, focus và luồng mobile với semantic locators | Chạy Playwright |
| QA31-08 | CI theo phạm vi | `../.github/workflows/lab6-verification.yml` | QA31-06, QA31-07 | Node 24, npm ci, Chromium và bốn cổng bắt buộc cho ex3.1 | actionlint, đối chiếu script và kiểm tra local |
| QA31-09 | Bàn giao và bằng chứng | `AGENTS.md`, `README.md`, `docs/`, WBS | QA31-07, QA31-08 | Có hướng dẫn chạy lại, Mermaid và ảnh thực tế | Kiểm tra tệp và kết quả |
| QA31-10 | Xác minh GitHub Actions | Workflow và ảnh run trên GitHub | QA31-08, URL repository | Run thực tế có kết luận và bằng chứng | Xem run tương ứng trên GitHub sau khi push được phép |

- **QA31-06–QA31-07 đạt.** Vitest chạy 8/8 unit tests và Playwright chạy 6/6 E2E tests trên Chromium headless, gồm 5 desktop và 1 mobile.
- **QA31-08 đạt tại máy.** Typecheck, ESLint, Vitest, Playwright và production build thành công. actionlint 1.7.12 trả mã 0 cho workflow.
- **QA31-09 đạt.** Lưu ảnh [dashboard](docs/dashboard.png), [completed filter](docs/completed-filter.png), [Vitest](docs/vitest-results.png) và [Playwright](docs/playwright-results.png). Ảnh kết quả test hiển thị transcript từ lệnh chạy local.
- **QA31-10 chờ URL repository.** Chưa push, chưa có lượt chạy hoặc ảnh GitHub Actions.
