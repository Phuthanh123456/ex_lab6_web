# Quy tắc chung — Lab 6 Web Application Development

- Trường: Trường Đại học Công nghệ Thông tin (UIT).
- Sinh viên: Thái Nguyễn Thanh Phú.
- MSSV: 24521364.
- Workspace: `D:\PhuThanh\Code\ex_lab6_web_application`.

## 1. Phạm vi và phát triển theo từng bước

- Workspace này độc lập với project `ex_lab6_web` trước đó.
- Chỉ chỉnh sửa Exercise được chỉ định trong yêu cầu hiện tại. Phát triển theo từng nhiệm vụ có thể kiểm chứng và không triển khai toàn bộ Lab trong một lần.
- Giữ các Exercise độc lập và dùng đúng tám thư mục hiện có: `ex0.1`, `ex0.2`, `ex1.1`, `ex1.2`, `ex2.1`, `ex2.2`, `ex3.1`, `ex3.2`. Không tạo thư mục Exercise trùng lặp.
- Không sao chép mã nguồn từ project Lab 6 cũ. Không sao chép mã nguồn hoặc giao diện của sinh viên khác.
- Mỗi Exercise có `project_rules.md`, `task_decomposition.md` và `README.md` khi được triển khai.
- Mỗi nhiệm vụ trong WBS (phân rã công việc) phải có ID, danh sách tệp, phụ thuộc, tiêu chí nghiệm thu và cách kiểm chứng. Kiểm tra mã nguồn sau từng nhiệm vụ và chỉ đánh dấu hoàn thành khi có bằng chứng thực tế.
- Chỉ tạo `AI_FAILURE_AUDIT.md` khi đề bài yêu cầu.

## 2. Tiêu chuẩn kỹ thuật

- Dùng React 19 và TypeScript với `strict: true` cho các Exercise frontend. Dùng Express 5 và Mongoose 8 khi đề bài yêu cầu backend.
- Dùng Zod để kiểm tra dữ liệu ở runtime khi phù hợp.
- Dùng HTML ngữ nghĩa, thiết kế responsive và bảo đảm các thao tác có thể thực hiện bằng bàn phím. Dọn dẹp tài nguyên do effect tạo ra khi effect chạy lại hoặc component unmount.
- Kiểm tra phiên bản package và tài liệu API chính thức trước khi sử dụng. Chỉ dùng API có căn cứ từ tài liệu chính thức.
- Không hardcode secret. Tệp `.env.example` phải dùng giá trị mẫu cho các biến cần cấu hình. Không commit `.env` hoặc thông tin xác thực riêng tư. Giữ secret ở phía máy chủ, ngoài mã và cấu hình được gửi tới trình duyệt.

## 3. Hệ thống thiết kế Campus Connect

- Dùng phong cách SaaS học thuật hiện đại với nền sáng trung tính, deep navy và teal làm màu nhận diện.
- Dùng kiểu chữ rõ ràng, khoảng cách và bố cục nhất quán trên desktop, tablet và mobile.
- Thể hiện các trạng thái trống, đang tải, thành công và lỗi khi phù hợp.
- Hạn chế hiệu ứng trang trí dư thừa và xây dựng giao diện riêng cho Campus Connect.

## 4. Tích hợp dịch vụ bên ngoài

- Khi Exercise yêu cầu Firebase, Pusher, MongoDB, S3/R2 hoặc Gemini, triển khai tích hợp thật và cung cấp `.env.example`, hướng dẫn cấu hình cùng dữ liệu kiểm thử, emulator hoặc chế độ phát triển cục bộ phù hợp.
- Ghi rõ kết quả đến từ mô phỏng cục bộ, tích hợp qua emulator hay tích hợp live. Chỉ báo cáo kết quả live khi đã trực tiếp kiểm thử trên dịch vụ thật.
- Không tạo dịch vụ trả phí khi chưa được cho phép.

## 5. Git

- Kiểm tra Git repository root của workspace. Nếu workspace chưa có repository, có thể khởi tạo một repository duy nhất ở cấp gốc sau khi xác minh không có repository lồng nhau.
- Không tạo `.git` riêng trong từng Exercise và không ghi đè repository Lab 6 cũ.
- Giữ mỗi commit tập trung vào một thay đổi và kiểm tra các tệp đã stage trước khi commit.
- Không force push. Chỉ push khi người dùng đã cung cấp GitHub repository đích và yêu cầu thao tác push.

## 6. Bàn giao sau mỗi Exercise

- Mã nguồn chạy được.
- `README.md` và `project_rules.md` của Exercise.
- WBS cập nhật trong `task_decomposition.md`.
- Kết quả kiểm chứng kèm ảnh chụp màn hình hoặc bằng chứng chạy thực tế.
- Sơ đồ kiến trúc Mermaid.
