# WBS — Exercise 3.1 Prompt A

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
