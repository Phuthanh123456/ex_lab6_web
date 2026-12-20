# WBS — Exercise 0.1

## Prompt A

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

## Prompt B

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| B01 | Giao diện và trạng thái | `src/App.tsx`, `src/styles.css`, `src/assets/` | A06 | Brand Campus Connect, trạng thái phiên, thông tin tài khoản và hành động trên desktop/mobile | Chromium, ảnh chụp và kiểm tra tràn ngang |
| B02 | Dialog và submit | `src/features/auth/AuthDialog.tsx` | A05–A07, B01 | Native dialog, focus, lỗi inline, chặn request sai và submit trùng | Kiểm thử bàn phím và theo dõi request |
| B03 | Kiểm thử xác thực | `src/features/auth/*.test.*`, `tests/auth.spec.ts`, `playwright.config.ts` | B02 | Validation, lỗi submit, phiên emulator và cleanup có kiểm thử | Vitest, Playwright và console Chromium |
| B04 | Tài liệu và bằng chứng | `README.md`, `project_rules.md`, `docs/` | B01–B03 | Mermaid, ảnh chụp thực tế, kết quả quality gates và phạm vi live | Rà soát artefact và Git staging |

### Trạng thái đã kiểm chứng

| ID | Trạng thái | Bằng chứng |
| --- | --- | --- |
| B01 | Hoàn thành | Chromium kiểm tra chiều rộng 1440, 768 và 390 px. Ảnh trang chính và hồ sơ được chụp trên ứng dụng chạy với Auth Emulator. |
| B02 | Hoàn thành | Playwright kiểm tra Enter, Tab, Shift+Tab, Escape, Cancel và trả focus. Email sai, mật khẩu yếu và xác nhận không khớp có mô tả liên kết với trường và không phát sinh POST đến emulator. Một thao tác gửi trùng chỉ tạo một request đăng nhập. |
| B03 | Hoàn thành | 9/9 Vitest và 4/4 Playwright đạt. StrictMode giữ một observer qua thao tác nhập và submit sai trong UI, rồi cleanup khi unmount. Luồng emulator xác nhận đăng ký, giữ phiên qua reload, đăng xuất, lỗi sai mật khẩu và đăng nhập đúng. Bài kiểm thử bố cục và bàn phím không ghi nhận lỗi console hoặc page error. |
| B04 | Hoàn thành | README và Mermaid độc lập, 7 ảnh Chromium, typecheck/lint/build đạt. Lighthouse 13.9.1 chấm Accessibility 100/100 trên trang chính signed out. |
