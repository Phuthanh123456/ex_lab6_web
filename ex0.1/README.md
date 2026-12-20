# Campus Identity Portal

Exercise 0.1, Prompt A của Lab 6 Web Application Development (UIT). Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

Ứng dụng hỗ trợ đăng ký, đăng nhập, xem hồ sơ và đăng xuất bằng tài khoản email/password. Prompt A xây dựng nền tảng xác thực. Prompt B bổ sung giao diện Campus Connect, biểu mẫu có phản hồi lỗi tại trường và kiểm thử trình duyệt.

## Chạy ứng dụng

Từ `ex0.1`, dùng Node.js 24 và npm. Trên PowerShell có thể dùng `npm.cmd` và `npx.cmd` nếu execution policy chặn các script PowerShell của npm.

```sh
npm ci
npm run dev
```

Khi thiếu cấu hình, ứng dụng vẫn mount và hiển thị **Firebase configuration unavailable**.

### Firebase Auth Emulator

Sao chép `.env.example` thành `.env.local`, đặt `VITE_FIREBASE_AUTH_EMULATOR=true` và giữ các placeholder. Mở hai terminal tại `ex0.1` và chạy lần lượt `npm run emulator` và `npm run dev`. App kết nối tới `http://127.0.0.1:9099` trong chế độ phát triển và dùng dự án `demo-campus-identity`. Dùng dữ liệu giả. Tài khoản trong phiên emulator mặc định sẽ mất khi emulator dừng.

### Firebase live

Trong Firebase Console, mở dự án bạn quản lý, đăng ký web app và bật **Authentication → Sign-in method → Email/Password**. Điền cấu hình web vào `.env.local`, tắt `VITE_FIREBASE_AUTH_EMULATOR` và khởi động lại Vite. Cấu hình `VITE_*` được đưa vào bundle phía trình duyệt. Giữ Firebase Admin credentials và khóa riêng ở phía máy chủ. Nếu dự án áp dụng password policy chặt hơn, Firebase sẽ kiểm tra thêm khi tạo tài khoản.

Tài liệu API được đối chiếu khi triển khai. [React createRoot](https://react.dev/reference/react-dom/client/createRoot) · [React StrictMode](https://react.dev/reference/react/StrictMode) · [Firebase Email/Password](https://firebase.google.com/docs/auth/web/password-auth) · [Firebase Auth Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth) · [Zod schemas](https://zod.dev/api) · [Vite environment variables](https://vite.dev/guide/env-and-mode).

## Kiến trúc

Sơ đồ độc lập có tại [docs/architecture.mmd](docs/architecture.mmd).

```mermaid
flowchart LR
    User["User"] --> UI["Authentication UI"]
    UI --> Zod["Zod validation"]
    Zod -->|"Valid credentials"| Service["Firebase Auth service"]
    Zod -->|"Field errors"| UI
    Service -->|"onAuthStateChanged"| Provider["Auth state provider"]
    Provider -->|"AuthContext / useAuth"| Updated["Updated UI"]
    Updated -->|"Sign out"| Service
```

Observer được đăng ký trong effect của provider. StrictMode chạy thêm một chu kỳ setup và cleanup khi phát triển. Form quản lý trường nhập liệu riêng. Login yêu cầu mật khẩu khác rỗng để hỗ trợ tài khoản đã tạo. Registration yêu cầu tối thiểu tám ký tự, có chữ và số, cùng xác nhận khớp.

Dialog dùng `showModal()` và `close()` cùng cơ chế giới hạn focus nguyên bản của trình duyệt. Tab di chuyển giữa các trường và nút trong dialog. Escape hoặc Cancel trả focus về nút mở. Sau khi xác thực thành công, focus chuyển về tiêu đề khu vực tài khoản vì nút mở được thay bằng hồ sơ. Khi submit, Zod chặn dữ liệu sai trước khi gọi Firebase và liên kết lỗi với từng input. Trong lúc chờ Firebase, form khóa lần submit tiếp theo.

## Kiểm chứng

```sh
npm run typecheck
npm run lint
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run test:emulator
```

`test:browser` chạy với cấu hình Firebase trống. `test:emulator` tự khởi động Auth Emulator và tạo tài khoản fixture duy nhất trong mỗi lần chạy, không cần Firebase project thật.

### Kết quả thực thi Prompt A

Môi trường Windows, Node.js 24.13.1, React 19.3.1, Vite 8.4.4, TypeScript 5.9.3, Firebase SDK 13.5.1 và Zod 4.6.7.

| Lệnh | Kết quả quan sát được |
| --- | --- |
| `npm run typecheck` | Mã thoát 0, không có lỗi TypeScript. |
| `npm run lint` | Mã thoát 0, không có lỗi ESLint. |
| `npm run build` | Mã thoát 0, Vite tạo `dist/index.html` và bundle. |
| `npm test` | 2 tệp, 9/9 test đạt. Test provider kiểm tra StrictMode, trạng thái và unsubscribe. |
| `npm run test:browser` | 1/1 đạt trên Chromium với cấu hình trống. |
| `npm run test:emulator` | 1/1 đạt trên Chromium với Auth Emulator. Xác nhận đăng ký, tên hiển thị sau reload, đăng xuất, báo lỗi sai mật khẩu và đăng nhập lại. |
| `npm audit --omit=dev` | Không phát hiện lỗ hổng ở dependency runtime tại thời điểm chạy. |

Firebase live chưa được kiểm thử. Audit đầy đủ báo 7 mục mức moderate trong cây phụ thuộc phát triển của Firebase CLI dùng cho emulator.

## Ảnh chụp Prompt B

Ảnh được chụp bằng Playwright trên Chromium khi chạy ứng dụng với Firebase Auth Emulator.

| Màn hình | Ảnh |
| --- | --- |
| Trang chính | [Desktop](docs/screenshots/main-interface.png) · [Mobile](docs/screenshots/main-mobile.png) |
| Đăng nhập | [Dialog](docs/screenshots/login-modal.png) |
| Đăng ký | [Desktop](docs/screenshots/registration-modal.png) · [Mobile](docs/screenshots/registration-mobile.png) |
| Lỗi kiểm tra dữ liệu | [Email, mật khẩu và xác nhận](docs/screenshots/validation-errors.png) |
| Hồ sơ đã xác thực | [Tài khoản fixture](docs/screenshots/authenticated-profile.png) |

Để chụp lại, đặt `CAPTURE_SCREENSHOTS=true` rồi chạy `npm run test:emulator`. Ảnh hero [campus.webp](src/assets/campus.webp) do ImageGen tích hợp tạo. Prompt yêu cầu ảnh ngang thư viện đại học Đông Nam Á hiện đại, mặt kính và gạch nung, ánh sáng chiều, tán cây, vài sinh viên ở xa, bố cục nhấn bên phải và không có chữ hay logo.

### Kết quả thực thi Prompt B

| Kiểm tra | Kết quả |
| --- | --- |
| Typecheck, lint và production build | Cả ba lệnh thoát với mã 0. |
| Vitest | 9/9 đạt. Bao gồm schema và kiểm tra observer trong StrictMode khi nhập, gửi dữ liệu sai và unmount. jsdom mô phỏng riêng lời gọi mở dialog. |
| Playwright smoke | 1/1 đạt với cấu hình Firebase trống. |
| Playwright + Firebase Auth Emulator | 3/3 đạt. Kiểm tra 1440, 768 và 390 px, thứ tự Tab, Escape, focus, lỗi inline, lỗi Firebase, chặn submit trùng và toàn bộ luồng đăng ký/đăng nhập/đăng xuất. Bài kiểm thử bố cục và bàn phím không ghi nhận lỗi console hay page error. |
| Lighthouse 13.9.1 Accessibility | 100/100 trên trang chính ở trạng thái signed out khi chạy với Auth Emulator. Kết quả chỉ phản ánh các kiểm tra tự động của Lighthouse tại màn hình đó. [Cách Lighthouse tính điểm](https://developer.chrome.com/docs/lighthouse/accessibility/scoring). |

Firebase live chưa được xác minh.
