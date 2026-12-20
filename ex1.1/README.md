# Campus Media Studio

Exercise 1.1 của Lab 6 Web Application Development (UIT). Sinh viên Thái Nguyễn Thanh Phú, MSSV 24521364.

`client/` dùng React 19, Vite và Firebase Modular SDK. `server/` dùng Express 5, Mongoose 8, Firebase Admin và AWS SDK v3. Prompt A tạo grant và ký URL PUT. Prompt B hoàn thiện đăng nhập, tải ảnh trực tiếp và xuất bản post metadata. [Sơ đồ Mermaid](docs/architecture.mmd).

## Chạy cục bộ

Dùng Node.js 24. Tại `ex1.1`, chạy `npm ci`. Sao chép `server/.env.example` thành `server/.env` và `client/.env.example` thành `client/.env.local`. Đặt cặp `S3_ACCESS_KEY_ID` và `S3_SECRET_ACCESS_KEY` ngẫu nhiên trong tệp server. Hai giá trị này cũng được dùng để khởi động RustFS.

```sh
docker compose --env-file server/.env up -d
npm run storage:init-local -w server
```

MongoDB và RustFS trong Compose chỉ bind cổng về loopback. Dùng các terminal riêng để chạy:

```sh
npm run auth:emulator
npm run dev:server
npm run dev:client
```

API mặc định ở `http://127.0.0.1:4311`. Auth Emulator ở `127.0.0.1:9199` với project `demo-campus-media`. Mở URL do Vite in ra. Vite chuyển tiếp `/api` từ frontend tới `MEDIA_API_PROXY_TARGET`. Khi triển khai bundle, phục vụ `/api` từ cùng origin qua reverse proxy. Với PowerShell có thể dùng `npm.cmd` khi execution policy chặn script npm.

Tạo tài khoản giả trong Auth Emulator bằng lệnh PowerShell sau, rồi dùng giá trị trả về để đăng nhập local.

```powershell
$studioLocalPassword = [guid]::NewGuid().ToString('N')
$studioLocalEmail = "studio-$([guid]::NewGuid().ToString('N'))@example.test"
$studioLocalBody = @{ email = $studioLocalEmail; password = $studioLocalPassword; returnSecureToken = $false } | ConvertTo-Json
Invoke-RestMethod 'http://127.0.0.1:9199/identitytoolkit.googleapis.com/v1/accounts:signUp?key=emulator-fixture' -Method Post -ContentType 'application/json' -Body $studioLocalBody | Out-Null
$studioLocalEmail
$studioLocalPassword
```

Có thể dùng MongoDB và S3-compatible storage đã chạy trên localhost thay cho Compose. Trên RustFS native, đặt `RUSTFS_CORS_ALLOWED_ORIGINS` bằng origin frontend thực tế. Compose đã cho phép `http://127.0.0.1:5173`, `http://localhost:5173` và origin kiểm thử `http://127.0.0.1:4312`. [RustFS trên Windows](https://docs.rustfs.com/en/installation/windows) · [RustFS CORS](https://docs.rustfs.com/en/administration/cors).

## Cấu hình AWS S3, Cloudflare R2 và Firebase live

| Thành phần | Cấu hình server |
| --- | --- |
| MongoDB | `MONGODB_URI` trỏ đến database của dự án. |
| AWS S3 | `S3_BUCKET`, `S3_REGION`. Bỏ `S3_ENDPOINT` và cặp khóa riêng của ứng dụng nếu dùng AWS credential provider chain. |
| Cloudflare R2 | `S3_BUCKET`, `S3_REGION=auto`, `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com` và cặp S3 API credentials của bucket. |
| Firebase live | Server dùng `FIREBASE_AUTH_MODE=live` và `FIREBASE_PROJECT_ID`, xóa `FIREBASE_AUTH_EMULATOR_HOST`, cấu hình Firebase Application Default Credentials. Client dùng `VITE_FIREBASE_AUTH_MODE=live` và cấu hình web công khai từ cùng project. Bật Email/Password trong Firebase Auth. |

Cấu hình thật chỉ nằm phía server. Server từ chối bật Auth Emulator trong `NODE_ENV=production`. Khi triển khai direct upload trên trình duyệt, cấu hình CORS của bucket cho origin frontend và cho phép PUT với `Content-Type` và `If-None-Match`. [Firebase xác minh ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens) · [Auth Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth) · [AWS SDK v3](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/javascript_s3_code_examples.html) · [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

## API

`POST /api/uploads/presign` nhận Bearer Firebase ID token và JSON.

```json
{ "mimeType": "image/png", "size": 2048 }
```

API nhận JPEG, PNG và WebP từ 1 byte đến 5 MiB. Token thiếu hoặc sai trả `401`. MIME hoặc size không hợp lệ trả `400`. Server lấy owner UID từ Firebase token đã xác minh và bỏ qua trường ngoài hợp đồng như `authorUid` hoặc `objectKey`.

`201 Created` trả `uploadId`, `uploadUrl`, `expiresAt` và `headers`. Gửi PUT trực tiếp với bytes ảnh làm body và các header được trả về. Browser tự tạo `Content-Length` theo kích thước body. URL ràng buộc MIME, số byte khai báo và `If-None-Match: *`. Header điều kiện ngăn ghi đè object đã tồn tại ở key đó. [Browser request headers](https://developer.mozilla.org/en-US/docs/Glossary/Forbidden_request_header) · [AWS conditional writes](https://docs.aws.amazon.com/us_en/AmazonS3/latest/userguide/conditional-writes.html) · [R2 conditional operations](https://developers.cloudflare.com/r2/api/s3/conditional-operations/).

Thời hạn mặc định là 120 giây, cấu hình tối đa 300 giây. MongoDB có TTL index cho grant hết hạn, còn storage đánh giá hạn theo URL.

`POST /api/posts` nhận Bearer token và JSON `{ "uploadId": "<id>", "caption": "..." }`. Client chỉ gửi request sau khi PUT thành công. Backend đối chiếu UID và hạn grant, dùng HEAD trên key đã cấp để kiểm tra MIME và kích thước, rồi lưu author UID, upload ID, media key, caption và timestamps. Mỗi upload ID có unique index nên chỉ tạo một bài khi có các request hoàn tất đồng thời. API trả `409` cho upload đã hoàn tất còn grant trong database. Grant đã hết hạn trả `410` nếu bản ghi còn tồn tại hoặc `404` sau khi TTL dọn bản ghi.

API trả URL GET đã ký có hiệu lực 300 giây cho phần xem trước bài đã đăng. URL được tạo từ object key của grant. Hai request JSON gửi Bearer token đến application API. PUT nhị phân đi trực tiếp tới storage với header đã ký và bảo vệ ghi đè. HEAD xác nhận metadata của object. [S3 HeadObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_HeadObject.html).

## Kiểm chứng

```sh
npm run typecheck -w server
npm run lint -w server
npm test -w server
npm run build
```

Chạy `npm run test:integration -w server` khi Auth Emulator đang chạy. Đặt `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9199` trong môi trường hoặc trong `server/.env`. Suite dùng MongoDB 8 chạy cục bộ bằng mongodb-memory-server và SDK thật để ký URL. Lần đầu có thể tải MongoDB binary. Đặt thêm `LOCAL_STORAGE_PUT=true` cùng cấu hình storage loopback để suite tạo bucket fixture riêng, thực hiện PUT, xác minh metadata qua HEAD và kiểm tra lần PUT thứ hai bị từ chối. Sau khi chạy, suite dọn bucket fixture và tiến trình MongoDB.

### Kết quả Prompt A

Client scaffold đã được mở từ bản build trên Chromium. [Ảnh Prompt A](docs/client-scaffold.png).

| Kiểm tra đã chạy | Kết quả |
| --- | --- |
| Backend typecheck, lint và build | Đạt. Client strict typecheck và Vite build cũng đạt. |
| Kiểm thử tự động | 11/11 đạt. Gồm header thiếu/sai, token sai, MIME/size sai, URL AWS SDK ký, ràng buộc header, owner và thời hạn. |
| Tích hợp local | 1/1 đạt với Firebase Auth Emulator, MongoDB 8.0.17 và RustFS 1.1.0 chạy native trên Windows. API trả 401 cho token thiếu/sai và 201 cho token hợp lệ. Grant trong MongoDB lưu UID đã xác minh và có TTL index. PUT trực tiếp trả 200, HEAD xác nhận MIME và số byte, PUT lặp trả 412. |
| Docker Compose | `docker compose --env-file server/.env.example config --quiet` đạt. Docker daemon chưa chạy nên kiểm thử tích hợp dùng tiến trình native. |

AWS S3, Cloudflare R2 và Firebase live chưa được kiểm thử. Không tạo tài nguyên cloud.

`npm audit` báo hai mục critical trong cây phụ thuộc Mongoose 8.24.15 / MongoDB driver 6.20.0. Bản sửa tự động được npm đề xuất chuyển sang Mongoose 9. Exercise giữ Mongoose 8 theo yêu cầu. Kiểm thử tại đây dùng MongoDB loopback với URI `mongodb://`. [Advisory MongoDB SRV](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) · [Advisory timeout](https://github.com/advisories/GHSA-77w5-j825-v4qm) · [Advisory OIDC](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).

### Kết quả Prompt B

```sh
npm run typecheck
npm run lint
npm run build
npm test -w server
npx playwright install chromium
npm run test:browser
```

Browser suite cần Auth Emulator, RustFS loopback với CORS cho `http://127.0.0.1:4312` và cấu hình storage trong `server/.env`. Suite tự chạy MongoDB cục bộ, khởi động backend ở cổng 4315, tạo tài khoản/bucket fixture và dọn bucket sau bài test. Đặt `CAPTURE_SCREENSHOTS=true` để tạo lại ảnh. SDK MongoDB của Mongoose giữ phiên bản Prompt A nên kết quả audit ở trên vẫn áp dụng.

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| Kiểm tra tĩnh | Typecheck strict, lint và build của client/server đạt. |
| Backend | 11/11 unit/HTTP checks và 1/1 suite tích hợp với Auth Emulator, MongoDB 8.0.17 và RustFS 1.1.0. Bao gồm owner sai, grant hết hạn, object thiếu, MIME/size sai, CDN URL tự khai, hai lần hoàn tất đồng thời và lưu đúng một post. |
| Chromium | 2/2 đạt. Đăng nhập, xem trước, upload, xuất bản, đăng xuất bằng bàn phím và kiểm tra mobile. PUT lỗi giữ bản nháp và không gửi metadata hoặc tăng số post. |
| Chrome DevTools Protocol | Ghi nhận JSON presign `201`, PUT `image/webp` trực tiếp tới RustFS `200`, JSON metadata `201`. Hai request API có Bearer, PUT không có Bearer. |

AWS S3, Cloudflare R2 và Firebase live chưa được xác minh. Bằng chứng Network dùng sự kiện từ Chrome DevTools Protocol và được trình bày lại thành bảng, với token và query đã ký được loại bỏ. [Bảng Network](docs/screenshots/network-evidence.jpg) · [Dữ liệu đã lược bỏ thông tin nhạy cảm](docs/network-evidence.json).

Ảnh Chromium từ luồng local. [Media Studio](docs/screenshots/media-studio.jpg) · [File preview](docs/screenshots/file-preview.jpg) · [Upload status](docs/screenshots/upload-status.jpg) · [Post published](docs/screenshots/post-published.jpg) · [Mobile](docs/screenshots/mobile.jpg).

Ảnh fixture [campus-courtyard.webp](tests/fixtures/campus-courtyard.webp) được tạo bằng ImageGen tích hợp. Prompt mô tả ảnh ngang chân thực của sân trường Đông Nam Á, lối đi dưới tán cây giữa các tòa gạch đất nung, ánh sáng cuối chiều, không có người nhận dạng được và không có chữ hoặc watermark.
