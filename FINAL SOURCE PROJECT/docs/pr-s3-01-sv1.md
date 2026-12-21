# Nội dung Pull Request S3-01 (Nhiệm vụ 3 — SV1)

**Thẻ công việc:** `S3-01` — Đồng bộ nhánh `dev` (tích hợp SV1 + SV3), Kiểm chứng Responsive `375px`/`768px`, Test liên thông SV1 ↔ SV3 & Chốt hồ sơ Video OBS (Bước 10)  
**Nhánh:** `feat/sv1-responsive-integration` vào `dev`  
**Title:** `feat(sv1): chuẩn hóa responsive cảm ứng 375px/768px, kiểm thử liên thông SV1-SV3 và chốt kịch bản OBS`

## 1. Phạm vi bàn giao Nhiệm vụ 3 (SV1)

- Đồng bộ đầy đủ nhánh `origin/dev` sau khi SV3 merge PR #3 (`feat/sv3-admin`) và PR #4 (`feat/sv3-responsive`), đảm bảo **0 xung đột** ở `css/responsive.css`, `docs/`, `db.json`.
- Nâng cấp chuẩn thao tác cảm ứng trên Mobile/Tablet bên trong **`VÙNG SV1`** của `css/responsive.css`:
  - Toàn bộ ô nhập liệu (`input`, `select`, `textarea`) trên `login.html`, `student-challenge-arena.html`, `student-submission.html` đạt `font-size: 16px` và `min-height: 44px` (ngăn iOS Safari tự phóng to màn hình).
  - Các nút bấm (`.btn`, `.auth-fill-btn`, nút lật Flashcard, ô stepper `.st-step`, đáp án `.st-quiz-option`) đạt vùng chạm `>= 40px–44px`, checkbox nhiệm vụ `.st-task-check` đạt `24×24px`.
  - Bảng `#demo-accounts-table`, `#project-tasks-list`, `#student-submissions-table` hiển thị dạng thẻ xếp chồng kèm `data-label` và `overflow-wrap: anywhere` ở `<= 768px`.
- Bổ sung bộ **8 ảnh kiểm chứng Responsive `375×812` & `768×1024`** tại `screenshots/sv1/s3-01/` (đồng bộ quy ước đặt tên với `screenshots/sv3/s3-01/`).
- Bổ sung hồ sơ PR Nhiệm vụ 2 (`docs/pr-s2-01-sv1.md`) và rà soát đối chiếu số dòng thực tế trong kịch bản quay Video OBS (`docs/obs-script-sv1.md`).
- **Đảm bảo Zero Conflict:** Không sửa bất kỳ tệp nào của SV2 và SV3; `db.json` được khôi phục nguyên bản sạch sẽ sau khi kết thúc kiểm thử.

## 2. Danh mục 8 ảnh kiểm chứng Responsive (`screenshots/sv1/s3-01/`)

Toàn bộ 8 màn hình SV1 đã được đo tự động ở cả **Light Mode & Dark Mode** tại `375×812` và `768×1024`: **0px tràn ngang (`scrollWidth <= innerWidth`)**, 0 lỗi Console, 0 lỗi 404.

| # | Tệp ảnh kiểm chứng | Màn hình & Kích thước | Tiêu chí đã xác minh |
|---|---|---|---|
| 1 | `screenshots/sv1/s3-01/1-index-375.png` | `index.html` (`375×812`) | Header tự xuống dòng gọn, Canvas Halftone co giãn chuẩn, 0 tràn ngang. |
| 2 | `screenshots/sv1/s3-01/2-login-375.png` | `pages/login.html` (`375×812`) | Ô nhập `16px`, nút `>= 40px`, bảng tài khoản demo xếp thẻ kèm `data-label`. |
| 3 | `screenshots/sv1/s3-01/3-dashboard-375.png` | `pages/student-dashboard.html` (`375×812`) | 4 KPI, biểu đồ vòng tròn Canvas 2D & Flashcard 3D co giãn vừa màn hình. |
| 4 | `screenshots/sv1/s3-01/4-arena-375.png` | `pages/student-challenge-arena.html` (`375×812`) | Select & textarea `16px`, đồng hồ đếm ngược xếp dọc cân đối, nút chạm `>= 40px`. |
| 5 | `screenshots/sv1/s3-01/5-project-svg-375.png` | `pages/student-project.html` (`375×812`) | Danh sách giai đoạn, sơ đồ SVG & bảng nhiệm vụ xếp thẻ + checkbox `24px`. |
| 6 | `screenshots/sv1/s3-01/6-submission-375.png` | `pages/student-submission.html` (`375×812`) | Form nộp bài `16px`, bảng lịch sử nộp bài xếp thẻ có `data-label`. |
| 7 | `screenshots/sv1/s3-01/7-dashboard-768.png` | `pages/student-dashboard.html` (`768×1024`) | Bố cục Tablet 2 cột KPI, biểu đồ Canvas & Flashcard cân đối. |
| 8 | `screenshots/sv1/s3-01/8-arena-768.png` | `pages/student-challenge-arena.html` (`768×1024`) | Stepper 2×2, đồng hồ & khung Trắc nghiệm nhanh rõ ràng trên Tablet. |

## 3. Kết quả Kiểm thử Tích hợp chéo SV1 ↔ SV3 (`LocalStorage` & `JSON Server :3000`)

| # | Kịch bản liên thông SV1 ↔ SV3 | LocalStorage | JSON Server `:3000` | Chi tiết xác minh thực tế |
|---|---|---|---|---|
| 1 | **Khóa / Mở khóa tài khoản** (`admin-user-management.html` ↔ `login.html`) | **PASS** | **PASS** | `admin01` khóa `student01` (`data-action="lock"`) → đăng xuất → `student01` thử đăng nhập bị chặn với thông báo *"Tài khoản này đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên."* → `admin01` mở khóa lại → đăng nhập bình thường. |
| 2 | **Cấu hình chương trình** (`admin-program-config.html` ↔ `student-challenge-arena.html`) | **PASS** | **PASS** | `admin01` tắt `#cfg-challenges` (`allowChallenges = false`) và lưu → vào `student-challenge-arena.html` xác nhận nút `#start-challenge-btn` bị khóa (`disabled = true`), badge đổi *"Sân chơi tạm đóng"* và hiện trạng thái đóng sân chơi → `admin01` bật lại như cũ. |
| 3 | **Điều hướng chéo Hồ sơ & Cài đặt** (Sidebar Học sinh → `profile.html` & `settings.html` → SV1) | **PASS** | **PASS** | `profile.html` hiển thị đúng thông tin `Lê Minh Khoa`; đổi Dark Mode (`dark`) & cỡ chữ lớn (`large`) ở `settings.html` → quay về `student-dashboard.html` đồng bộ tức thì `data-theme="dark"` & `data-font-size="large"`, 0 lỗi Console. |
| 4 | **Tích hợp CRUD JSON Server trên 8 trang SV1** | **PASS** | **PASS** | `POST /submissions` (Arena & Submission), `PATCH /tasks/tsk_02` (Project SVG), `PATCH /submissions/subm_02` lưu bền vững vào `db.json`; Role Guard chuyển `student01` truy cập `admin-dashboard.html` về `403.html`; thanh `● DEMO` (`forceEmpty`, `forceError`) hoạt động đủ. |

## 4. Liên kết Video OBS giảng giải (Bước 10 — Điền sau khi quay xong)

- **Kịch bản chi tiết (đã đối chiếu khớp 100% số dòng code sau khi merge `dev`):** `docs/obs-script-sv1.md`
- **Link Video OBS (Google Drive / YouTube Unlisted):** `[SV1 dán link video 5–8 phút tại đây trước khi chốt thẻ Trello]`
