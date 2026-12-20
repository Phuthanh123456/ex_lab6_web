# Phân tích sáu nhóm kỹ năng web developer

## 1. Strict Typing & Runtime Schemas

- **Định nghĩa.** TypeScript strict kiểm tra kiểu lúc phát triển. Runtime schema kiểm tra dữ liệu thật khi dữ liệu đi qua form, HTTP, realtime hoặc tool.
- **Vai trò.** Giảm lỗi do trạng thái thiếu trường hoặc cùng một payload được các lớp diễn giải khác nhau. Ranh giới nhận dữ liệu cần kiểm tra trước khi logic nghiệp vụ sử dụng.
- **Năng lực kỹ thuật.** Dùng discriminated union cho trạng thái, thu hẹp `unknown`, dùng Zod cho kiểu dữ liệu và quy tắc liên trường, chuyển lỗi schema thành thông báo có thể hành động.
- **Lỗi thường gặp.** Ép kiểu response JSON, bỏ qua dữ liệu realtime sai schema, tin validation frontend hoặc kiểm tra mật khẩu nhưng quên trường xác nhận.
- **Kiểm chứng.** Chạy `tsc --noEmit` và test payload thiếu trường, sai kiểu, sai quy tắc liên trường. Kiểm tra request có bị chặn ở đúng ranh giới.
- **Ứng dụng.** Ex0.1 dùng schema đăng ký để kiểm tra cả mật khẩu và xác nhận. Ex0.2 xác thực delta trước khi cập nhật feed.
- **Liên quan nghề nghiệp.** Trong phỏng vấn intern, có thể giải thích đường đi của dữ liệu không đáng tin từ form đến API và cách giữ contract ổn định khi thay đổi tính năng.

[TypeScript strict](https://www.typescriptlang.org/tsconfig/strict.html) · [Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md)

## 2. Modern Component Architectures

- **Định nghĩa.** Chia UI theo trách nhiệm, giữ dữ liệu nguồn ở cấp phù hợp và tính thông tin dẫn xuất khi render. Effect đồng bộ React với hệ thống bên ngoài.
- **Vai trò.** Giữ vòng đời subscription, fetch và tài nguyên nhất quán. Thành phần nhỏ giúp thay đổi UI mà vẫn kiểm thử logic độc lập.
- **Năng lực kỹ thuật.** Quản lý provider, hook và reducer, dùng stable key, cleanup tài nguyên do effect sở hữu, xử lý snapshot và delta đến khác thứ tự.
- **Lỗi thường gặp.** Dùng index làm key, lưu số thống kê ở state riêng, tái đăng ký khi nhập ký tự hoặc để snapshot cũ ghi đè sự kiện mới.
- **Kiểm chứng.** Render trong StrictMode, theo dõi số listener, thay đổi input và unmount. Hoán đổi thứ tự snapshot/delta và kiểm tra state UI sau khi thêm mục.
- **Ứng dụng.** Ex0.2 giữ delta trong lúc chờ snapshot. Ex3.1 tính bộ lọc và tiến độ từ cùng một danh sách task.
- **Liên quan nghề nghiệp.** Có thể trình bày quyết định về ranh giới component, state và effect qua một lỗi tái hiện được trong PR.

[React Effects](https://react.dev/learn/you-might-not-need-an-effect) · [Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md)

## 3. Robust Backend & Security

- **Định nghĩa.** Thiết kế API giữ đúng quyền truy cập, tính toàn vẹn và trạng thái dữ liệu khi gặp input sai, thao tác lặp hoặc dịch vụ phụ trợ lỗi.
- **Vai trò.** Các quyết định về danh tính, quyền sở hữu và dữ liệu được lưu phải nằm phía server.
- **Năng lực kỹ thuật.** Xác minh token, kiểm quyền theo tài nguyên, kiểm giới hạn upload và định dạng thật, ánh xạ lỗi HTTP, bảo đảm completion một lần bằng ràng buộc dữ liệu.
- **Lỗi thường gặp.** Tin UID hoặc URL do client khai, chỉ dựa vào phần mở rộng, trả lỗi SDK thô, cấp quyền ghi quá rộng hoặc cho phép request hoàn tất lặp tạo thêm bản ghi.
- **Kiểm chứng.** Test token thiếu hoặc sai, owner sai, grant hết hạn, file lỗi và hai completion đồng thời. Đối chiếu request, metadata storage và số bản ghi lưu.
- **Ứng dụng.** Ex1.1 kiểm object trước khi ghi post metadata. Ex1.2 kiểm multipart, định dạng và ảnh giải mã được trước khi lưu.
- **Liên quan nghề nghiệp.** Giải thích được quyết định phân quyền, handling lỗi và rủi ro dependency bằng bằng chứng test là nội dung phù hợp cho portfolio backend.

[Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md)

## 4. Automated CI/CD & Observability

- **Định nghĩa.** CI tự động kiểm thay đổi. CD chuẩn hóa bước đưa bản build đến môi trường phù hợp. Observability dùng logs, metrics và traces để hiểu hành vi hệ thống.
- **Vai trò.** Các cổng kiểm tra lọc lỗi trước merge. Telemetry giúp điều tra hành vi sau khi chạy và gắn lỗi với một request hoặc phiên bản.
- **Năng lực kỹ thuật.** Dùng lockfile, chạy typecheck, lint, unit và browser E2E; chuẩn bị staging và rollback; dùng request ID, log có cấu trúc, metric có đơn vị và trace theo luồng.
- **Lỗi thường gặp.** Bỏ qua lỗi của gate bắt buộc, báo CI remote từ log local, ghi token vào log hoặc dùng một mẫu latency để suy ra xu hướng.
- **Kiểm chứng.** Kiểm YAML, chạy các lệnh từ cài đặt sạch, xác nhận run GitHub Actions khi có repository. Đối chiếu network waterfall với request và phân biệt timing browser với metric vận hành dài hạn.
- **Ứng dụng.** Ex3.1 có bốn quality gate. Ex2.2 ghi console, request, kích thước và LCP cục bộ cho fixture.
- **Liên quan nghề nghiệp.** Một PR có kết quả gate và báo cáo lỗi truy vết được thể hiện khả năng phối hợp với reviewer và vận hành.

[OpenTelemetry Signals](https://opentelemetry.io/docs/concepts/signals/) · [Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md)

## 5. AI Verification Discipline

- **Định nghĩa.** Quy trình yêu cầu đầu ra do AI tạo có tiêu chí kiểm tra, bằng chứng và quyết định của người chịu trách nhiệm trước khi áp dụng.
- **Vai trò.** Giữ phạm vi thay đổi nhỏ, dễ xem xét và tái hiện khi một đề xuất sai hoặc môi trường thay đổi.
- **Năng lực kỹ thuật.** Dùng AGENTS.md theo scope, fixture và mock model; đặt step cap và deadline; review diff, phê duyệt theo ID và kiểm lại kết quả.
- **Lỗi thường gặp.** Cho model tự cấp quyền ghi, tin lời mô tả “test đã chạy”, thử với fixture thiếu đại diện hoặc coi mock như bằng chứng model live.
- **Kiểm chứng.** Kiểm đúng 20 bước khi model tiếp tục gọi tool, test thiếu duyệt và patch stale, lưu diff, quyết định và kết quả kiểm lại.
- **Ứng dụng.** Ex2.2 yêu cầu host nhận phê duyệt rồi sửa bản sao tạm. Ex3.1 ghi lệnh kiểm tra và hướng dẫn review trong AGENTS.md.
- **Liên quan nghề nghiệp.** Với hướng AI-oriented Web Developer, có thể demo một thay đổi có xuất xứ, giới hạn quyền và bằng chứng sau sửa.

[Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md)

## 6. MCP Tooling & Accessibility

- **Định nghĩa.** MCP cung cấp giao diện cho ứng dụng khám phá và gọi tool. Accessibility làm giao diện nhận biết và thao tác được bằng các phương thức như bàn phím hoặc công nghệ hỗ trợ.
- **Vai trò.** Tool có contract rõ giúp agent lấy dữ liệu trong phạm vi cho phép. Accessibility snapshot giúp quan sát accessible name, role và trạng thái của UI.
- **Năng lực kỹ thuật.** Đăng ký tool với input/output schema, xử lý lỗi có cấu trúc, quản lý transport và cleanup. Dùng HTML ngữ nghĩa, label, quản lý focus và kiểm các luồng bàn phím.
- **Lỗi thường gặp.** Để stdout của stdio lẫn debug, đọc ngoài workspace, thiếu label, làm mất focus khi đóng dialog hoặc suy rộng một điểm Lighthouse thành kết luận WCAG.
- **Kiểm chứng.** Dùng MCP client thật kiểm discovery, errors và cleanup. Kiểm accessible name và focus bằng Playwright, bổ sung kiểm thủ công với bàn phím và screen reader theo tiêu chí WCAG liên quan.
- **Ứng dụng.** Ex2.1 cung cấp tool đọc workspace. Ex2.2 phát hiện ô thiếu nhãn và kiểm lại tên sau bản vá. Ex0.1 dùng native dialog và kiểm khôi phục focus.
- **Liên quan nghề nghiệp.** Portfolio có thể chứng minh năng lực xây tool cho đội web qua một luồng QA có output rõ, quyền hẹp và kết quả trình duyệt tái hiện được.

[W3C WAI · WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/) · [Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md)
