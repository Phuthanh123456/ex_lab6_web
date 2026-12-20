# Developer Skills & Career Readiness

Exercise 3.2 · Lab 6 Web Application Development · UIT

Portfolio của Thái Nguyễn Thanh Phú trình bày sáu nhóm năng lực, bằng chứng theo Exercise và lộ trình tám tuần. Dữ liệu có thể lọc theo trạng thái và tìm theo kỹ năng, Exercise hoặc nội dung bằng chứng.

## Chạy portfolio

Từ `ex3.2/`, dùng Node.js 24:

```powershell
npm ci
npm run dev
```

Mở URL Vite in trong terminal. Portfolio không cần biến môi trường hoặc dịch vụ ngoài. Để xem bản build, chạy `npm run build` rồi `npm run preview`.

## Tài liệu phân tích và nguồn dữ liệu

- [Phân tích kỹ năng](SKILLS_ANALYSIS.md) trình bày sáu nhóm năng lực và cách kiểm chứng.
- [Ma trận bằng chứng](SKILL_EVIDENCE_MATRIX.md) nối các năng lực với source và kết quả thực hiện của Ex0.1–Ex3.1.
- [Mức độ sẵn sàng nghề nghiệp](CAREER_READINESS.md) định hướng Web Developer Intern và lộ trình AI-oriented Web Developer.
- [Quy tắc](project_rules.md) · [WBS và kết quả kiểm tra tài liệu](task_decomposition.md) · [Sơ đồ truy vết](docs/architecture.mmd).

Prompt B dùng bản tóm tắt có kiểu trong [evidence.ts](src/evidence.ts), đối chiếu với ma trận và lộ trình Prompt A. Chữ nhỏ dưới từng bằng chứng là đường dẫn tương đối từ Git root. Các tài liệu phân tích có thể tải từ portfolio.

| Trạng thái | Ý nghĩa |
| --- | --- |
| Implemented | Có mã nguồn cho chức năng được mô tả. |
| Verified | Có bản ghi kiểm chứng trong môi trường được ghi trên thẻ. |
| Planned | Là bước phát triển tiếp theo trong ma trận hoặc lộ trình. |
| Not verified | Có chế độ hoặc mục tiêu tích hợp, còn thiếu kiểm chứng trong phạm vi ghi trên thẻ. |

## Kiểm chứng và ảnh thật

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright mở bản build trên Vite preview, kiểm render, tài liệu tải được, tương tác bàn phím, lọc kết hợp và bố cục mobile. Đặt `$env:CAPTURE_E2E = '1'` trước khi chạy E2E để cập nhật ảnh.

[Desktop](docs/screenshots/portfolio-desktop.png) · [Bộ lọc](docs/screenshots/portfolio-filter.png) · [Mobile](docs/screenshots/portfolio-mobile.png) · [Lộ trình](docs/screenshots/portfolio-roadmap.png)

Tài liệu API đã đối chiếu. [React createRoot](https://react.dev/reference/react-dom/client/createRoot) · [Vite static assets](https://vite.dev/guide/assets.html) · [Playwright web server](https://playwright.dev/docs/test-webserver)
