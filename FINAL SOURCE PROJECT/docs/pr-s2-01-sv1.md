# Nội dung Pull Request S2-01

**Thẻ công việc:** `S2-01` — Hoàn thiện logic nghiệp vụ & kiểm chứng luồng Học sinh (SV1)  
**Nhánh:** `feat/sv1-student-portal` vào `dev` *(đã merge tại commit `f2f19a0`, đồng bộ lên `main`)*  
**Title:** `feat(sv1): hoàn thiện module Học sinh, kiểm chứng luồng S2-01 và responsive 375px`

## 1. Tóm tắt thay đổi trong S2-01

- Chuẩn hóa tương tác dữ liệu trên 5 module JS của SV1 (`auth.js`, `student-dashboard.js`, `student-arena.js`, `student-project.js`, `student-submission.js`):
  - `js/modules/auth.js`: tự động gán thuộc tính `data-label` cho bảng tài khoản demo (`#demo-accounts-table`) để hiển thị dạng thẻ xếp chồng trên Mobile; kiểm chứng chặn tài khoản bị khóa (`student03` – `disabled`) và lưu trữ (`teacher02` – `archived`).
  - `js/modules/student-dashboard.js`: bổ sung `getById('users', userId)` kiểm tra trạng thái tài khoản mới nhất song song với `getAll` 7 thực thể (`projects`, `tasks`, `challenges`, `submissions`, `scores`, `badges`, `subjects`); xác nhận biểu đồ vòng tròn tiến độ Canvas 2D và 8 thẻ Flashcard lật 3D hoạt động ở cả Light/Dark Mode.
  - `js/modules/student-challenge-arena.html` + `js/modules/student-arena.js`: kiểm chứng trọn luồng bấm giờ `setInterval`, nhập đủ 4 bước khoa học (`>= 10` ký tự/bước), nộp bài vào `submissions` và vòng Trắc nghiệm nhanh kèm lời giải thích.
  - `js/modules/student-project.js`: kiểm chứng lọc nhiệm vụ theo phân môn trên sơ đồ `#stem-interdisciplinary-svg` và cập nhật trạng thái nhiệm vụ qua `update('tasks', taskId, { status })`.
  - `js/modules/student-submission.js`: tích hợp `getById` + `update` khi sửa/nộp lại bài cũ, tự tải lại lịch sử `loadSubmissionsData()` và bắn Toast chuẩn `Đã gửi bài nộp thành công!`.
- Bổ sung trọn bộ **6 ảnh kiểm chứng luồng nghiệp vụ** tại `screenshots/sv1/s2-01/` (đồng bộ cấu trúc với `screenshots/sv3/s2-03/`).

## 2. Danh mục 6 ảnh kiểm chứng (`screenshots/sv1/s2-01/`)

| # | Tệp ảnh kiểm chứng | Luồng / Kịch bản đã xác minh |
|---|---|---|
| 1 | `screenshots/sv1/s2-01/1-chan-tai-khoan-khoa-student03.png` | Đăng nhập tài khoản bị vô hiệu hóa `student03 / 123456` → bị chặn, hiện lỗi `#login-form-error` và Toast đỏ. |
| 2 | `screenshots/sv1/s2-01/2-dashboard-flashcard-3d-darkmode.png` | Đăng nhập `student01` → lật mặt sau thẻ Flashcard 3D trên `student-dashboard.html` kết hợp bật Dark Mode (`[data-theme="dark"]`). |
| 3 | `screenshots/sv1/s2-01/3-dau-truong-4-buoc-nop-bai.png` | Bắt đầu thử thách tính giờ trên `student-challenge-arena.html` → hoàn thành đủ 4 bước (*Quan sát → Giả thuyết → Thực hiện → Kết luận*) → nộp bài thành công & kiểm tra Trắc nghiệm nhanh. |
| 4 | `screenshots/sv1/s2-01/4-so-do-svg-va-cap-nhat-nhiem-vu.png` | Tick checkbox hoàn thành nhiệm vụ trên `student-project.html` (cập nhật `2 / 4 hoàn thành`) & click nút phân môn `M – Toán học` trên sơ đồ SVG để lọc nhánh. |
| 5 | `screenshots/sv1/s2-01/5-nop-san-pham-du-an-thanh-cong.png` | Điền báo cáo dự án + URL minh chứng trên `student-submission.html` → gửi thành công (`POST /submissions`), bảng lịch sử tự cập nhật lên `5 bài`. |
| 6 | `screenshots/sv1/s2-01/6-responsive-mobile-375px.png` | Kiểm thử giao diện Responsive Mobile `375×812` trên `student-dashboard.html` (0 tràn ngang, KPI & biểu đồ Canvas co giãn gọn gàng). |

## 3. Kết quả tự kiểm thử S2-01

- **Console & Tài nguyên:** `0` lỗi JavaScript runtime, `0` lỗi `404` tài nguyên (`.css`, `.js`, `.svg`).
- **Responsive (`1440px`, `768px`, `375px`):** `0` tràn ngang (`scrollWidth <= innerWidth`) trên cả 8 trang của SV1.
- **Phân vùng sở hữu tệp:** Không chỉnh sửa bất kỳ tệp nào của SV2 và SV3 (`js/api.js`, `js/main.js`, `css/style.css`, `db.json`, `js/seed-data.js` giữ nguyên 100%).
