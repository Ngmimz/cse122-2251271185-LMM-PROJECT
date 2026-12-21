# Pull Request SV2 — Giao diện Giáo viên, Xác thực & Bảng xếp hạng

**Nhánh:** `feat/sv2-teacher-workspace` vào `dev`

**Title:** `[SV2] Tích hợp 8 màn hình Giáo viên, Đăng ký/Quên mật khẩu, Thông báo & Bảng xếp hạng Canvas`

## Đã làm (thuần phạm vi SV2, không đụng file SV1/SV3)

- **8 trang HTML (`pages/`):**
  - `register.html`, `forgot-password.html` (công khai, liên kết hai chiều với `login.html` và `index.html`).
  - `notifications.html` (lọc Chưa đọc / Đã đọc / Lưu trữ, đánh dấu tất cả đã đọc, khôi phục, xóa vĩnh viễn, Giáo viên/Admin gửi thông báo mới).
  - `teacher-dashboard.html` (KPI giảng dạy, hàng đợi bài nộp chờ chấm, Progress Ring bằng Canvas, Top 5 học sinh, dự án đang triển khai).
  - `teacher-project-design.html` (CRUD Dự án STEM theo 3 giai đoạn, phân công nhiệm vụ S-T-E-M cho học sinh, bật/tắt hoàn thành task, lưu trữ mềm & khôi phục, thông báo tự động khi mở dự án mới).
  - `teacher-challenge-manage.html` (CRUD Thử thách 4 chặng tương thích `student-arena.js` với `timeLimit` tính bằng giây và độ khó `easy/medium/hard`, lưu trữ mềm & khôi phục).
  - `teacher-grading.html` (Chấm điểm rubric 4 tiêu chí `0–100`, đồng bộ trạng thái `completed`/`rejected` cho `submissions`, upsert bản ghi `scores` theo `submissionId`, tính lại `rank` và gửi thông báo tới học sinh).
  - `teacher-leaderboard.html` (Podium Top 3, biểu đồ cột Canvas 2D hỗ trợ Light/Dark mode và tooltip tương tác, lọc theo lớp/môn/tiêu chí, xuất CSV UTF-8 BOM).
- **CSS (`css/pages/teacher.css` + `VÙNG SV2` trong `css/responsive.css`):** dùng token của `css/style.css`, giới hạn class prefix `.tc-*` / `.lb-*` và `body[data-page]`, đáp ứng 1440px / 768px / 390px.
- **JS (`js/leaderboard.js` + 7 module trong `js/modules/`):** tuân thủ `initApp({ allowedRoles, pageTitle, activeNav, layout })`, `loadWithState`/`renderState`, `applySubjectColors`, `remove` (tasks/notifications) và `softDelete`.
- **Wireframes (`design/sv2/*.svg`):** 8 bản phác thảo kiến trúc cho 8 màn hình SV2.

## Đồng bộ liên vai trò SV1 ↔ SV2 ↔ SV3

1. `student-submission.html` (SV1) gửi bài (`pending`) → `teacher-grading.html` (SV2) chấm rubric → cập nhật `submissions.status = 'completed'`, upsert `scores` theo `submissionId` → `student-submission.html` và `student-dashboard.html` hiển thị ngay điểm & phản hồi mới.
2. `teacher-grading.html` đồng thời tạo bản ghi `notifications` cho `studentId` → badge `#notify-btn` (SV1/SV3) báo chưa đọc và hiển thị trong `notifications.html` (SV2).
3. `teacher-challenge-manage.html` (SV2) lưu thử thách chuẩn schema `challenges` → dùng được ngay tại `student-challenge-arena.html` (SV1) và `visitor-challenge-preview.html` (SV3).
4. Màu môn S-T-E-M từ `admin-program-config.html` (SV3) được đồng bộ qua `applySubjectColors`.

## Kiểm thử trình duyệt

- 8 màn hình SV2 ở desktop (`1440×900`), tablet (`768×1024`), mobile (`390×844`) và Dark Mode: không lỗi Console, không lỗi HTTP 4xx/5xx, không tràn ngang.
- Đã kiểm tra luồng chéo Học sinh nộp bài → Giáo viên chấm điểm → cập nhật BXH Canvas & thông báo cho Học sinh.
