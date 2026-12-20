# Mức độ sẵn sàng nghề nghiệp

## Định hướng

**Vị trí mục tiêu: Web Developer Intern**, với hướng phát triển **AI-oriented Web Developer**. Nền tảng portfolio gồm UI React có kiểm thử, API có kiểm quyền với storage local và quy trình QA có agent. Năng lực được đánh giá theo công việc đã làm và bằng chứng có thể mở trong repository.

## Năng lực hiện tại và khoảng trống

| Năng lực | Điểm mạnh có bằng chứng | Kỹ năng cần bổ sung |
| --- | --- | --- |
| Frontend | React và TypeScript strict, phân chia component/state, accessible form và keyboard flow. | Kiểm screen reader, hỗ trợ nhiều browser, tối ưu tương tác dựa trên profiling, persistence có xử lý dữ liệu cũ. |
| Backend security | Xác minh token, kiểm owner, giới hạn file, PUT theo grant, xử lý lỗi HTTP và test hoàn tất đồng thời. | Thiết lập quy trình threat modeling, theo dõi dependency, quản lý quyền storage và vòng đời key từ staging, đo tải hợp lệ và chính sách xử lý upload bỏ dở. |
| Testing discipline | Phân biệt test domain, HTTP, emulator, integration suite và browser E2E. Có bằng chứng cho trường hợp failure, cleanup và keyboard. | Kiểm contract giữa các phiên bản, phân tích test không ổn định, lưu artifact lỗi, bổ sung kịch bản recovery và remote CI. |
| Agentic AI và MCP | Đăng ký tool typed, MCP stdio/HTTP loopback, bounded agent, kiểm diff và phê duyệt do host giữ. Có trace và snapshot accessibility trước/sau. | Đánh giá chất lượng model trên một tập fixture, theo dõi chi phí và thời gian, kiểm hành vi tool với input bất ngờ. Demo hiện dùng mock model. |
| Production engineering | Khóa dependency, build, khai báo CI, ghi evidence network và biết tách log từng tầng. | Staging, release/rollback, quản lý secret, log/metric/trace có tương quan, alerting và xử lý sự cố. Chưa có bằng chứng deploy production hoặc run CI remote. |

[Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md)

## Lộ trình học tập đề xuất

| Thời gian | Việc thực hành | Kết quả dùng để tự đánh giá |
| --- | --- | --- |
| Tuần 1–2 | Chọn một API upload. Viết threat model ngắn cho auth, storage và metadata. Kiểm advisory theo lockfile, bổ sung test quyền và mô tả chính sách cleanup. | Có bảng quyền, test từ chối và một quyết định xử lý dependency kèm nguồn. |
| Tuần 3–4 | Chạy CI ở repo được cấp, lưu artifact test lỗi, tạo bộ contract fixtures và kiểm trình duyệt thứ hai. Thực hiện walkthrough NVDA cho dialog và task board. | Link CI theo commit, một lỗi có test tái hiện và báo cáo keyboard/screen reader có ghi giới hạn. |
| Tuần 5–6 | Dựng staging khi có quyền, nối log với request ID và trace cho luồng upload. Chọn metric lỗi/latency, kiểm hành vi khi storage lỗi và diễn tập rollback. | Có trace đã loại dữ liệu nhạy cảm, ngưỡng đọc được, hướng dẫn xử lý sự cố và log rollback. |
| Tuần 7–8 | Chạy MCP QA trên nhiều fixture với mock model. Nếu được cấp model live, đối chiếu số đề xuất đúng, timeout và số bước trên cùng tập fixture. Giữ review thủ công trước mọi apply. | Báo cáo so sánh theo mẫu thử, diff đã duyệt và bằng chứng browser sau sửa. |

## Chuẩn bị portfolio và phỏng vấn

- **Ex1.1 · Thiết kế API.** Giải thích vì sao token chỉ gửi tới application API và vì sao hai yêu cầu hoàn tất đồng thời chỉ lưu một post. Dẫn [bằng chứng Network](../ex1.1/docs/network-evidence.json) và [WBS](../ex1.1/task_decomposition.md).
- **Ex3.1 · Chất lượng thay đổi.** Demo một thao tác chạy được bằng bàn phím, chỉ ra test chặn hồi quy và giải thích sự khác nhau giữa chạy gate local và kết luận trên GitHub Actions. Dẫn [bằng chứng Playwright](../ex3.1/docs/playwright-results.png).
- **Ex2.2 · QA có AI hỗ trợ.** Mở artifact của luồng từ chối và luồng được duyệt, giải thích step cap và lý do quyền ghi ở host. Dẫn [kết quả được duyệt](../ex2.2/docs/qa-approved.json) và [kết quả từ chối](../ex2.2/docs/qa-rejected.json).

## Cách sử dụng nguồn

Sáu nhóm kỹ năng lấy từ slide bài giảng. Các con số và nhận định thị trường trong slide thuộc nguồn bài giảng và chưa được đối chiếu với nghiên cứu gốc trong lần rà soát này, nên không dùng để kết luận về nhu cầu tuyển dụng. Các liên kết kỹ thuật trong bài phân tích dẫn tới tài liệu chính thức đã được mở để đối chiếu khái niệm. Mức độ sẵn sàng nghề nghiệp ở đây là đánh giá định tính dựa trên artifact của Lab 6.
