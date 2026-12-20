# WBS — Exercise 3.2 Prompt A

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
