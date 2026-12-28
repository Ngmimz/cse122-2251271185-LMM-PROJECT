# StemQuest – Hệ thống hỗ trợ giảng dạy và học tập môn STEM tích hợp

> Bài tập lớn **CSE122 – Phát triển ứng dụng Web cơ bản** · Đề tài **BTL-36**

StemQuest là ứng dụng web đa trang giúp giáo viên thiết kế **dự án liên môn S-T-E-M** (Khoa học · Công nghệ · Kỹ thuật · Toán học), học sinh giải **thử thách 4 bước** (Quan sát → Giả thuyết → Thực hiện → Kết luận), và quản trị viên điều phối tài khoản, phân môn, huy hiệu.

**Công nghệ:** HTML5 semantic · CSS3 (Custom Properties, Grid, Flexbox) · Vanilla JavaScript ES6 Modules · Canvas 2D · SVG inline · JSON Server (mock API) với fallback LocalStorage.
Không dùng Bootstrap, Tailwind, jQuery, Chart.js hay bất kỳ thư viện UI nào.

---

## 1. Phân công 24 màn hình (8 / 8 / 8)

| # | SV1 – Học sinh + Dùng chung | SV2 – Giáo viên + Dùng chung | SV3 – Quản trị + Khách + Dùng chung |
|---|---|---|---|
| 1 | `index.html` | `pages/register.html` | `pages/profile.html` |
| 2 | `pages/login.html` | `pages/forgot-password.html` | `pages/settings.html` |
| 3 | `pages/403.html` | `pages/notifications.html` | `pages/visitor-stem-overview.html` |
| 4 | `pages/404.html` | `pages/teacher-dashboard.html` | `pages/visitor-challenge-preview.html` |
| 5 | `pages/student-dashboard.html` | `pages/teacher-project-design.html` | `pages/visitor-topic-feedback.html` |
| 6 | `pages/student-challenge-arena.html` | `pages/teacher-challenge-manage.html` | `pages/admin-dashboard.html` |
| 7 | `pages/student-project.html` | `pages/teacher-grading.html` | `pages/admin-user-management.html` |
| 8 | `pages/student-submission.html` | `pages/teacher-leaderboard.html` | `pages/admin-program-config.html` |

| | Tệp JS phụ trách | Thực thể `db.json` |
|---|---|---|
| **SV1** | `js/main.js`, `modules/auth.js`, `modules/hero-sunset.js`, `modules/student-dashboard.js`, `modules/student-arena.js`, `modules/student-project.js`, `modules/student-submission.js` | projects (R), tasks (C/R/U), challenges (R), submissions (C/R/U), scores (R) |
| **SV2** | `js/leaderboard.js`, `modules/teacher-dashboard.js`, `modules/teacher-projects.js`, `modules/teacher-challenges.js`, `modules/teacher-grading.js`, `modules/teacher-leaderboard.js`, `modules/register-reset.js`, `modules/notifications.js` | projects, tasks, challenges (C/R/U/D mềm), submissions (R/U), scores (C/R/U) |
| **SV3** | `js/api.js`, `js/api-probe.js`, `modules/admin-dashboard.js`, `modules/admin-users.js`, `modules/admin-config.js`, `modules/visitor.js`, `modules/profile-settings.js`, `modules/challenge-trial.js`, `modules/experiment-log.js` (bảng số đo, cả nhóm dùng), tiện ích `modules/activity.js`, `modules/subjects.js`, `modules/form-focus.js` | users (C/R/U/D mềm), subjects (C/R/U/vô hiệu hóa), badges (C/R/U/D mềm), feedbacks (C/R/U), programConfig (R/U), thống kê toàn bộ |

Tệp dùng chung (`css/style.css`, `css/responsive.css`, `db.json`, `js/seed-data.js`) chỉ sửa khi cả nhóm đã thống nhất, mỗi người tự giữ tệp `css/pages/*.css` và `js/modules/*.js` của mình để tránh xung đột Git.

## 2. Tài khoản demo

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Học sinh | `student01` | `123456` |
| Giáo viên | `teacher01` | `123456` |
| Quản trị viên | `admin01` | `123456` |
| Khách có tài khoản | `guest01` | `123456` |

Ngoài ra có `student02` (hoạt động), `student03` (**đã khóa**), `teacher02` (**đã lưu trữ**) để trình diễn các trạng thái tài khoản.

Nút **● DEMO** ở góc trái dưới mỗi trang cho phép: đăng nhập nhanh theo vai trò, bật `forceError` / `forceEmpty`, tăng độ trễ để quay video trạng thái loading, và nạp lại dữ liệu mẫu. Có thể ẩn nút này trong **Cài đặt**.

## 3. Cách chạy

> ⚠️ **Không mở bằng `file://`** (nhấp đúp tệp HTML). Trình duyệt chặn ES6 Modules khi không có máy chủ, trang sẽ trắng.

### Cách 1 – Chỉ cần Live Server (dữ liệu lưu LocalStorage)
1. Mở thư mục dự án bằng VS Code, cài extension **Live Server**.
2. Chuột phải `index.html` → **Open with Live Server**.
3. Khi mở tab, `js/api.js` dò `http://localhost:3000` một lần trong 800 ms; không có server thì đọc/ghi LocalStorage cho cả phiên (dữ liệu mồi từ `js/seed-data.js`).

Lần dò chạy trong Web Worker (`js/api-probe.js`) nên không để lại dòng đỏ `ERR_CONNECTION_REFUSED` trong Console khi server tắt. Riêng trình duyệt nhân WebKit (như Safari) vẫn ghi một dòng cho mỗi tab, web chạy bình thường. Bản đưa lên mạng (`https`) không dò.

### Cách 2 – Live Server + JSON Server (dữ liệu ghi thẳng vào `db.json`)
```bash
npx json-server@0.17.4 db.json --port 3000
```
Giữ cửa sổ terminal này, sau đó mở trang bằng Live Server như Cách 1. Trang **Cài đặt → Dữ liệu trình diễn** cho biết đang dùng nguồn dữ liệu nào. Nếu bật JSON Server sau khi đã mở web, bấm **Kiểm tra lại** ở đó hoặc mở tab mới.

- Không cần thêm `--watch`: có cờ này, JSON Server tự khởi động lại khi hai lần ghi đến quá sát nhau. `js/api.js` đã giãn các lần ghi nên lỡ dùng vẫn chạy đúng. Muốn sửa tay `db.json` thì tắt server, sửa, rồi chạy lại lệnh trên.
- `.vscode/settings.json` bảo Live Server bỏ qua `db.json`. Thiếu nó, mỗi lần web ghi dữ liệu trang sẽ tự tải lại giữa chừng. Tệp này có ở cả thư mục gốc repo và thư mục chứa `index.html`, nên mở thư mục nào trong hai thư mục đó bằng VS Code cũng được.
- Mọi bản ghi đọc/ghi qua JSON Server được chép sang LocalStorage, nên khi server tắt web chạy tiếp với dữ liệu mới nhất. Thay đổi làm lúc server tắt chỉ nằm trong LocalStorage, không tự ghi ngược vào `db.json`.

> Dùng đúng phiên bản `0.17.4`: bản 1.x đổi cú pháp lọc và cách xử lý ID.

### Đồng bộ `db.json` → `js/seed-data.js`
Sau khi sửa `db.json`, sinh lại tệp seed (PowerShell, chạy ở thư mục gốc):
```powershell
$raw = Get-Content db.json -Raw -Encoding UTF8; $out = "// Tệp sinh tự động từ db.json — KHÔNG sửa tay.`nexport const DEFAULT_DB = " + $raw.TrimEnd() + ";`n"; [IO.File]::WriteAllText("$PWD\js\seed-data.js", $out, (New-Object Text.UTF8Encoding $false))
```
Sau đó bấm **Nạp lại dữ liệu mẫu** (thanh DEMO hoặc trang Cài đặt) trên máy của bạn. Chỉ tăng `DB_VERSION` trong `js/api.js` khi cả nhóm đồng ý: mọi trình duyệt sẽ tự nạp dữ liệu mới và mất những gì đã nhập thử.

## 4. Cấu trúc thư mục

```
├── index.html               # Trang chủ (root)
├── db.json                  # Mock API cho JSON Server
├── .vscode/settings.json    # Live Server bỏ qua db.json
├── pages/                   # 23 trang HTML
├── css/
│   ├── style.css            # Design System + component dùng chung
│   ├── responsive.css       # Tablet ≤1024px, Mobile ≤768px
│   └── pages/               # visitor.css, student.css, teacher.css, admin.css
├── js/
│   ├── seed-data.js         # DEFAULT_DB = nội dung db.json
│   ├── api.js               # CRUD + fallback LocalStorage + 9 trạng thái dữ liệu
│   ├── api-probe.js         # Web Worker dò JSON Server, server tắt thì Console vẫn sạch
│   ├── main.js              # initApp, Role Guard, Toast, Modal, renderState
│   ├── leaderboard.js       # Canvas xếp hạng (SV2)
│   └── modules/             # Mỗi trang một module
├── docs/  design/  assets/
```

## 5. Hợp đồng kỹ thuật chính

- Mọi trang gọi `initApp({ allowedRoles, pageTitle, activeNav })` từ `js/main.js`; khung `header/sidebar/footer` được dựng động.
- Giao diện tối là mặc định khi người xem chưa chọn. Quy tắc nằm ở `getTheme()` trong `js/main.js` và dòng script trong `<head>` của 24 trang, muốn đổi thì phải đổi cả hai chỗ.
- Ảnh ở khối "Bên trong StemQuest" của trang chủ (`assets/images/preview-*.webp`) chụp từ web thật, mỗi màn hình một bản sáng và một bản tối. Đổi giao diện ba màn hình đó thì chụp lại.
- Mọi đường dẫn đi qua `BASE_PATH` (`'.'` ở root, `'..'` trong `pages/`) – chạy đúng trên Live Server và GitHub Pages.
- Mọi chuỗi người dùng nhập khi đưa vào DOM phải qua `escapeHTML()`.
- `js/api.js`: `getAll` / `getById` (GET), `create` (POST), `update` (PATCH), `replace` (PUT), `softDelete` (PATCH `status`), `remove` (DELETE).
- Bước **Thực hiện** của thử thách có bảng số đo (`modules/experiment-log.js`), dùng chung cho Đấu trường và phần chơi thử của Khách. Bài nộp lưu ở trường tùy chọn `measurements: [{ label, value, unit }]`, trang Chấm bài hiện lại cho giáo viên; bài cũ không có trường này vẫn chấm bình thường.
- Khách chơi thử thử thách ngay trong trang xem trước (`modules/challenge-trial.js`): có đồng hồ và gợi ý, không gọi API, không lưu bài, không tính điểm. Admin tắt **Cho phép Khách xem trước** thì Khách cũng không chơi thử được.
- Không xóa cứng dữ liệu nghiệp vụ: dùng `softDelete(resource, id, 'archived' | 'disabled')`. `remove()` chỉ chấp nhận `tasks` và `notifications`.
- 9 trạng thái dữ liệu khai báo ở `DATA_STATES` trong `js/api.js`: 4 trạng thái của lời gọi API (`loading`, `empty`, `success`, `error`) và 5 trạng thái của bản ghi (`pending`, `completed`, `rejected`, `disabled`, `archived`). `loadWithState(loader, onState)` báo từng trạng thái cho giao diện; `toDataState(record)` quy `status` trong `db.json` về 9 trạng thái này.
- Class CSS tương ứng: `.state-loading`, `.state-empty`, `.state-error`, `.badge-success`, `.badge-pending`, `.badge-rejected`, `.badge-completed`, `.badge-disabled`, `.badge-archived`.

## 6. Quy ước commit (Conventional Commits)

| Tiền tố | Dùng khi | Ví dụ |
|---|---|---|
| `feat(svX):` | Thêm chức năng | `feat(sv3): thêm modal khóa tài khoản ở admin-user-management` |
| `fix(svX):` | Sửa lỗi | `fix(sv3): sửa lỗi lọc người dùng theo trạng thái` |
| `style(svX):` | Chỉ đổi giao diện/định dạng | `style(sv3): chỉnh khoảng cách thẻ thử thách trên mobile` |
| `refactor(svX):` | Tái cấu trúc, không đổi hành vi | `refactor(sv3): tách hàm vẽ biểu đồ cột trong admin-dashboard` |
| `docs(svX):` | Tài liệu | `docs(sv3): cập nhật bảng tài khoản demo trong README` |

Mỗi SV làm trên nhánh riêng (`feat/sv1-*`, `feat/sv2-*`, `feat/sv3-*`, `fix/svX-*`) tách từ `dev` và tạo Pull Request vào `dev`. Nhánh `main` chỉ nhận merge từ `dev`.
