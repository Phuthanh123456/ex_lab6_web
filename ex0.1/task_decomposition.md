# WBS — Exercise 0.1, Prompt A

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| A01 | React mounting | `index.html`, `src/main.tsx` | — | React 19 mount trong StrictMode bằng createRoot | Kiểm tra entry point và chạy smoke test |
| A02 | TypeScript strict | `package.json`, `tsconfig.json`, `eslint.config.js`, `vite.config.ts` | A01 | ESM và strict, lint và typecheck đạt | Chạy typecheck, lint, build |
| A03 | Firebase initialization | `src/lib/firebase.ts`, `.env.example`, `firebase.json` | A02 | SDK modular, hiện trạng thái thiếu cấu hình, hỗ trợ emulator | Kiểm tra import và chạy hai chế độ |
| A04 | Authentication contracts | `src/features/auth/authTypes.ts`, `authService.ts`, `AuthContext.ts`, `useAuth.ts` | A03 | Kiểu rõ ràng cho user, login, registration và auth state | Kiểm tra mã và chạy typecheck |
| A05 | Zod validation | `src/features/auth/authSchemas.ts`, `authSchemas.test.ts` | A04 | Từ chối tên, email, mật khẩu và xác nhận không hợp lệ | Chạy kiểm thử schema |
| A06 | Authentication lifecycle | `src/features/auth/AuthProvider.tsx`, `authService.ts` | A03–A05 | Observer ổn định, cleanup, trạng thái và thao tác auth hoạt động | Chạy kiểm thử StrictMode và emulator |
| A07 | Accessible forms | `src/App.tsx`, `src/features/auth/AuthDialog.tsx` | A05–A06 | Dialog, label, bàn phím, form submit và phản hồi trạng thái | Kiểm thử trình duyệt |
| A08 | Testing | `src/**/*.test.*`, `tests/`, `playwright.config.ts` | A01–A07 | Có bằng chứng cho mounting, validation, observer và auth | Chạy các suite và kiểm tra đầu ra |
| A09 | Documentation | `README.md`, `project_rules.md`, `task_decomposition.md` | A01–A08 | Hướng dẫn cấu hình, Mermaid và kết quả thực tế | Đối chiếu lệnh và kết quả |

## Trạng thái đã kiểm chứng

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| A01 | Hoàn thành | Chromium mount thành công với cấu hình Firebase trống. Entry point dùng `createRoot` và `StrictMode`. |
| A02 | Hoàn thành | `strict: true`, `type: module`, typecheck, lint và production build đạt. |
| A03 | Hoàn thành | Import modular từ `firebase/app` và `firebase/auth`. Smoke test hiển thị thông báo thiếu cấu hình. Playwright kết nối Auth Emulator thật. |
| A04 | Hoàn thành | Typecheck đạt với các interface và kiểu trạng thái phân biệt theo `status`. |
| A05 | Hoàn thành | 8 test schema đạt, gồm tên, email, mật khẩu và xác nhận sai. |
| A06 | Hoàn thành | Test StrictMode xác nhận hai lần setup với một observer còn hoạt động, không tăng khi input mẫu thay đổi và không còn observer sau unmount. E2E emulator xác nhận đăng ký, giữ phiên khi reload, logout và login. |
| A07 | Hoàn thành | Chromium kiểm tra label, focus trường lỗi đầu tiên, mở/gửi bằng Enter, đóng bằng Escape và trả focus về nút mở. |
| A08 | Hoàn thành | 9 test Vitest và 2 test Playwright đạt. |
| A09 | Hoàn thành | Đã đối chiếu hướng dẫn với lệnh đã chạy. README có sơ đồ Mermaid, chế độ cấu hình và kết quả thực thi. |
