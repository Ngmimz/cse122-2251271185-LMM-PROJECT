# Nội dung Pull Request S1-01

**Nhánh:** `feat/sv1-css-js-modules` vào `dev`

**Title:** `feat(sv1): implement landing, auth, error pages and student portal screens`

## Description

- Implement 8 HTML screens owned by SV1: `index`, `login`, `403`, `404`, `student-dashboard`, `student-challenge-arena`, `student-project`, `student-submission`.
- Add SV1 technical wireframes in `design/sv1/` and `design/mockups/sv1/` (8 PNG, `1440×900`) and update `design/figma-link.txt`.
- Implement SV1 stylesheet in `css/pages/student.css` using shared Design Tokens (`style.css`) with full Light/Dark Mode support, 3D CSS flip flashcards, countdown timer alert states, interactive STEM SVG styling, and responsive rules inside `VÙNG SV1` of `css/responsive.css` (`1024px`, `768px`, `420px`).
- Implement `js/modules/auth.js`:
  - Landing page (`index.html`): interactive HTML5 Canvas 2D Halftone Knowledge Mountain (`#hero-matrix-canvas`) reacting to pointer & Dark Mode (`themechange`), plus dynamic session-aware header.
  - Login page (`pages/login.html`): demo quick-fill buttons (`.auth-fill-btn`), strict Username/Email + Password validation (`setFieldError`), status checks (`disabled` / `archived` / `active`), safe internal `?redirect=` handling, and role-based home redirection.
- Implement `js/modules/student-dashboard.js` (**Cách 3 & Cách 4 – Mục 11**):
  - 4 real-time KPI cards (`projects`, `tasks`, `challenges`, `scores`) for `session.user.id`.
  - Retina-aware HTML5 Canvas 2D Radial/Donut Progress chart (`#student-progress-canvas`) showing completion percentage and S-T-E-M subject breakdown.
  - 8 interdisciplinary S-T-E-M 3D flip flashcards (`#flashcard`) accessible via click, button, and keyboard (`Enter`/`Space`).
  - Active badges progress tracking (`Đã mở khóa` vs `Đang phấn đấu`) and full `loading` / `empty` / `error` state coverage.
- Implement `js/modules/student-arena.js` (**Cách 2 & Cách 5 – Mục 11**):
  - Countdown timer (`setInterval`, `JetBrains Mono`) with warning (`<=60s`), critical (`<=15s`), and auto-lock timeout (`00:00`) + retry flow.
  - 4-step scientific method stepper (*Quan sát → Giả thuyết → Thực hiện → Kết luận*) with per-step validation (`>= 10` characters), collapsible hints, and structured submission creation (`api.create('submissions', ...)`).
  - Quick STEM multiple-choice quiz (`#quick-quiz-box`) filtered by subject with instant answer verification and scientific explanation.
- Implement `js/modules/student-project.js` (**Cách 1 – Mục 11**):
  - Project selector, phase goals list, and interactive S-T-E-M SVG diagram (`#stem-interdisciplinary-svg`) supporting mouse & keyboard filtering across `S`, `T`, `E`, `M`.
  - Tasks data table (`data-label` mobile-ready) with instant checkbox status updates (`completed` ↔ `in_progress`) persisted via `api.update('tasks', ...)`.
- Implement `js/modules/student-submission.js`:
  - Categorized `<optgroup>` selector for active Projects & Challenges, strict form validation (`content >= 20` chars, valid `http://` or `https://` URL).
  - Create new submission and Edit/Resubmit existing `pending`/`rejected` submissions (`C/R/U`), joined with `scores` to display teacher grades and feedback.
- Add acceptance screenshots at `1440px` in `screenshots/sv1/` (`1440×900`), `screenshots/sv1/full-page/`, and workflow verification evidence in `screenshots/sv1/s2-01/` (disabled account blocking, 3D Flashcard + Dark Mode, 4-step challenge submission, interactive SVG task update, project submission, and `375px` mobile responsive view).

## Tuân thủ phân vùng sở hữu tệp (Zero Conflict với SV2 & SV3)

- **Không chỉnh sửa** bất kỳ tệp dùng chung hay tệp của SV2, SV3: `js/api.js`, `js/main.js`, `css/style.css`, `css/pages/admin.css`, `css/pages/visitor.css`, `db.json`, `js/seed-data.js` giữ nguyên 100%.
- Trong `css/responsive.css`, chỉ bổ sung quy tắc bên trong phân vùng `VÙNG SV1`.

## Cách kiểm tra

1. Mở `index.html` bằng Live Server, di chuột trên đồ họa núi Halftone Canvas và thử bật/tắt giao diện Sáng/Tối.
2. Chuyển sang `pages/login.html`:
   - Thử đăng nhập `student03` / `123456` để kiểm chứng chặn tài khoản bị vô hiệu hóa.
   - Bấm **Điền nhanh** ở dòng `student01` rồi bấm **Đăng nhập** để vào `student-dashboard.html`.
3. Đi qua 4 trang Học sinh (`Tổng quan` → `Đấu trường thử thách` → `Dự án của tôi` → `Bài nộp`), thử lật Flashcard 3D, bấm giờ giải thử thách 4 bước, click lọc môn trên sơ đồ SVG, tick hoàn thành nhiệm vụ và gửi bài nộp mới.
4. Bật bảng `● DEMO` ở góc dưới trái để kiểm chứng `forceEmpty`, `forceError` (có nút *Thử lại*), và thu nhỏ khung nhìn ở `1440px`, `768px`, `375px`.

## Giới hạn đã biết

- Liên kết sang các trang thuộc phạm vi SV2 (`register.html`, `forgot-password.html`, `notifications.html`, `teacher-*.html`) sẽ chờ nhánh của SV2 merge vào `dev` để hoạt động đầy đủ.
- Khi JSON Server (`localhost:3000`) không bật, `api.js` tự động thăm dò 1 lần và chuyển mượt sang `LocalStorage`.
