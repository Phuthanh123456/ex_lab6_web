# WBS — Exercise 3.2

## Prompt A

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| CR01 | Lập phạm vi | `project_rules.md`, `task_decomposition.md` | Quy tắc repository | Chỉ sửa Ex3.2, đối chiếu đủ bảy Exercise | Git status và rà phạm vi |
| CR02 | Phân tích kỹ năng | `SKILLS_ANALYSIS.md` | CR01 | Sáu nhóm, mỗi nhóm đủ bảy tiêu chí | Kiểm đếm mục và đối chiếu tiêu đề |
| CR03 | Truy vết bằng chứng | `SKILL_EVIDENCE_MATRIX.md` | CR01–CR02 | Source và bản ghi của bảy Exercise, có giới hạn và cải thiện | Mở source, parse JSON, kiểm link |
| CR04 | Định hướng và lộ trình | `CAREER_READINESS.md` | CR03 | Điểm mạnh, khoảng trống và lộ trình có sản phẩm kiểm được | Đối chiếu ma trận và yêu cầu |
| CR05 | Độ chính xác và bàn giao | `README.md`, `docs/architecture.mmd`, WBS và các tài liệu trên | CR02–CR04 | Nguồn kỹ thuật xác thực, tách tuyên bố thị trường, bàn giao trong một commit | Kiểm link Markdown, staged diff và Git scope |

## Kết quả kiểm tra

- **CR01–CR02 đạt.** Rà scope bằng Git và kiểm cấu trúc bài phân tích. Có sáu nhóm, mỗi nhóm đủ bảy tiêu chí.
- **CR03 đạt.** Kiểm đủ Ex0.1–Ex3.1. Đối chiếu JSON về status/Bearer của Ex1.1, số test Ex1.2, HTTP 403 và cleanup Ex2.1, quyết định cùng accessible name của Ex2.2, hai viewport trong smoke test Ex3.1. Dùng WBS và test source để truy vết các kết quả còn lại.
- **CR04 đạt.** Hồ sơ có hướng Web Developer Intern, nhánh AI-oriented và bốn giai đoạn học với đầu ra kiểm được.
- **CR05 đạt.** Kiểm 64 liên kết nội bộ trong sáu tệp Markdown. Đã mở tài liệu chính thức của TypeScript, React, OpenTelemetry và W3C. Phần nghề nghiệp không lấy số liệu tuyển dụng từ slide. Kiểm `git diff --cached --check` và danh sách tệp stage.

Các suite của Exercise trước được đối chiếu qua bản ghi, không chạy lại trong Prompt A.

## Prompt B

| ID | Nhiệm vụ | Tệp | Phụ thuộc | Tiêu chí nghiệm thu | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| CR06 | Nền tảng portfolio | `package*.json`, `index.html`, `tsconfig.json`, `*.config.*`, `src/main.tsx` | CR05 | React 19, Vite, TypeScript strict và ESLint | Install, typecheck, lint, build |
| CR07 | Dữ liệu và lọc | `src/evidence.ts`, `tests/evidence.test.ts` | CR03, CR06 | Sáu nhóm, đường dẫn có thật, bốn trạng thái và bộ lọc dẫn xuất | Unit tests và đối chiếu repository |
| CR08 | Portfolio responsive | `src/App.tsx`, `src/styles.css`, `tests/portfolio.spec.ts` | CR07 | Có hồ sơ, thẻ, bộ lọc, tài liệu tải được và lộ trình | Chromium desktop/mobile, keyboard E2E |
| CR09 | Bàn giao | `docs/`, `README.md`, `project_rules.md`, WBS | CR06–CR08 | Ảnh thật, Mermaid, hướng dẫn chạy lại và atomic commit | Rà ảnh, tài liệu và staged diff |

- **CR06 đạt.** Typecheck, ESLint và Vite production build đều trả mã 0. Bundle xuất ba tài liệu Markdown có thể tải độc lập.
- **CR07 đạt.** Vitest 8/8. Đã đối chiếu 18/18 đường dẫn của các mục bằng chứng với Git root và kiểm phân bố đủ bốn trạng thái.
- **CR08 đạt.** Playwright 3/3 trên Chromium với production preview. Đã kiểm sáu nhóm, ba tệp tải được, lộ trình bốn giai đoạn, lọc kết hợp, focus khi xóa bộ lọc và mobile 390 px không tràn ngang. Bài kiểm thử toàn bộ portfolio không ghi nhận lỗi console hoặc page error.
- **CR09 đạt.** Lưu bốn ảnh thực tế gồm desktop 1440 px, bộ lọc, mobile 390 px và lộ trình. README và Mermaid đã cập nhật. Đã kiểm tra tên tệp stage và `git diff --cached --check`.
