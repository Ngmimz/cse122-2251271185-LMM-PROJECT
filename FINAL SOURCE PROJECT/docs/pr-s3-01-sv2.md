# Nội dung Pull Request S3-01 (Hoàn thiện chi tiết & Kiểm thử chéo SV2)

**Nhánh:** `feat/sv2-polish-responsive` vào `dev`  
**Title:** `feat(sv2): bổ sung validation đặc tả, kiểm thử chéo SV1-SV2-SV3 và ảnh responsive 375px/768px`

## 1. Bổ sung 4 chi tiết kỹ thuật chuẩn đặc tả SV2

- **`pages/teacher-project-design.html` & `js/modules/teacher-projects.js`:**
  - Bọc nhóm chọn lĩnh vực S-T-E-M và danh sách nhiệm vụ bằng `<fieldset><legend>` chuẩn HTML5 ngữ nghĩa.
  - Thêm validation kiểm tra **hạn nộp dự án (`dueDate`) lớn hơn ngày hiện tại** (`#err-proj-due`).
- **`pages/teacher-challenge-manage.html` & `js/modules/teacher-challenges.js`:**
  - Bổ sung trạng thái & nút chuyển đổi **Vô hiệu hóa (`disabled`) / Kích hoạt (`active`)** kèm tab lọc **Vô hiệu hóa** và badge `.badge-disabled`.
- **`js/modules/teacher-grading.js`:**
  - Bổ sung validation hiển thị lỗi trực tiếp trên form (`#err-grading-rubric`) khi điểm từng tiêu chí rubric nằm ngoài khoảng `0–25` (`0 <= total <= 100`).
- **`css/responsive.css` (`VÙNG SV2`):**
  - Đảm bảo vùng chạm nút `>= 40px`, ô nhập liệu `16px` / `44px`, checkbox `22×22px` trên Mobile `<= 768px`, chỉ chỉnh trong `VÙNG SV2`.

## 2. Kết quả Kiểm thử Chéo SV2 ↔ SV1 & SV3 (`1440×900`)

| # | Luồng kiểm thử chéo | Kết quả | Chi tiết xác minh |
|---|---|---|---|
| 1 | `teacher-project-design.html`: `<fieldset>` & validation `dueDate > today` | **PASS** | Nhập `2026-12-21` bị chặn với lỗi *"Hạn nộp dự án phải lớn hơn ngày hiện tại."*; đổi `2026-12-28` lưu thành công. |
| 2 | `teacher-challenge-manage.html` ↔ `student-challenge-arena.html` & `visitor-challenge-preview.html` | **PASS** | Vô hiệu hóa `chl_01` → ẩn ngay khỏi danh sách thi đấu của `student01` và trang xem trước Khách; kích hoạt lại → hiển thị bình thường. |
| 3 | `teacher-grading.html` (validation `0–25` + đồng bộ `submissions → scores`) | **PASS** | Nhập `30` bị chặn kèm `#err-grading-rubric`; chấm hợp lệ `86/100` (`subm_02`) đồng bộ `scores`, BXH & thông báo tới `student01`. |
| 4 | `forgot-password.html` & `register.html` ↔ `admin-user-management.html` | **PASS** | Chặn `student03` đang bị Admin khóa khi khôi phục mật khẩu; tài khoản mới đăng ký `sv2qa` hiển thị ngay ở bảng quản lý người dùng của `admin01`. |

## 3. Bộ ảnh kiểm chứng Responsive 375×812 & 768×1024 (`screenshots/sv2/s3-01/`)

Toàn bộ 8 màn hình SV2 đạt **0 lỗi Console**, **0 lỗi HTTP >= 400** và hiển thị gọn trên Mobile `375×812` & Tablet `768×1024`:

| # | Tệp ảnh | Màn hình & Kích thước | Ghi chú |
|---|---|---|---|
| 1 | `screenshots/sv2/s3-01/1-register-375.png` | `pages/register.html` (`375×812`) | Ô nhập 44px, nút 40px, không tràn ngang |
| 2 | `screenshots/sv2/s3-01/2-forgot-password-375.png` | `pages/forgot-password.html` (`375×812`) | Thanh bước OTP tự xếp 1 cột gọn |
| 3 | `screenshots/sv2/s3-01/3-notifications-375.png` | `pages/notifications.html` (`375×812`) | Bộ lọc tab & danh sách thông báo vừa khung 375px |
| 4 | `screenshots/sv2/s3-01/4-teacher-dashboard-375.png` | `pages/teacher-dashboard.html` (`375×812`) | Kiểm tra mở/đóng drawer mobile + bảng thẻ |
| 5 | `screenshots/sv2/s3-01/5-teacher-project-design-375.png` | `pages/teacher-project-design.html` (`375×812`) | Form, task builder & card dự án không tràn |
| 6 | `screenshots/sv2/s3-01/6-teacher-challenge-manage-375.png` | `pages/teacher-challenge-manage.html` (`375×812`) | Lưới 4 chặng & card thử thách xếp 1 cột |
| 7 | `screenshots/sv2/s3-01/7-teacher-grading-375.png` | `pages/teacher-grading.html` (`375×812`) | Bảng chấm điểm chuyển dạng thẻ có `data-label` |
| 8 | `screenshots/sv2/s3-01/8-teacher-leaderboard-375.png` | `pages/teacher-leaderboard.html` (`375×812`) | Top 3 Podium, Canvas & bảng BXH vừa khung |
| 9 | `screenshots/sv2/s3-01/9-teacher-dashboard-768.png` | `pages/teacher-dashboard.html` (`768×1024`) | Lưới KPI 2×2 & bảng chờ chấm cân đối |
| 10 | `screenshots/sv2/s3-01/10-teacher-grading-768.png` | `pages/teacher-grading.html` (`768×1024`) | Bộ lọc, KPI & bảng bài nộp Tablet |
| 11 | `screenshots/sv2/s3-01/11-teacher-leaderboard-768.png` | `pages/teacher-leaderboard.html` (`768×1024`) | Biểu đồ Canvas BXH co giãn chuẩn trong khung |
