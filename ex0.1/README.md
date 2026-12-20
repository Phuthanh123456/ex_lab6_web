# Campus Identity Portal

Exercise 0.1, Prompt A của Lab 6 Web Application Development (UIT). Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

Ứng dụng minh họa đăng ký, đăng nhập và đăng xuất bằng email/password. Prompt A cung cấp biểu mẫu HTML tối thiểu để kiểm chứng nền tảng xác thực. Giao diện hoàn chỉnh thuộc prompt sau.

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

```mermaid
flowchart LR
    Entry["React createRoot + StrictMode"] --> Provider["AuthProvider"]
    Entry --> App["App + native dialog"]
    App --> Context["AuthContext / useAuth"]
    Provider --> Context
    App --> Zod["Zod schemas"]
    Provider --> Service["Auth service"]
    Service --> Zod
    Service --> SDK["Firebase Modular Auth"]
    Config["Vite env / Firebase initialization"] --> SDK
    SDK --> Target["Auth Emulator hoặc Firebase live"]
    SDK -->|"onAuthStateChanged"| Provider
```

Observer được đăng ký trong effect của provider. StrictMode chạy thêm một chu kỳ setup và cleanup khi phát triển. Form quản lý trường nhập liệu riêng. Login yêu cầu mật khẩu khác rỗng để hỗ trợ tài khoản đã tạo. Registration yêu cầu tối thiểu tám ký tự, có chữ và số, cùng xác nhận khớp.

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

### Kết quả thực thi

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
