# Nội dung Pull Request S3-01 (Nhiệm vụ 3 — SV1)

**Thẻ công việc:** `S3-01` — Kiểm thử tích hợp End-to-End, đồng bộ nhánh cuối & chuẩn bị Video OBS giảng giải (Bước 10)  
**Nhánh:** `feat/sv1-integration-obs` vào `dev`  
**Title:** `docs(sv1): hoàn thiện hồ sơ PR S2-01, kịch bản quay OBS và báo cáo kiểm thử tích hợp JSON Server`

## 1. Phạm vi bàn giao Nhiệm vụ 3 (SV1)

- Bổ sung hồ sơ PR còn thiếu của Nhiệm vụ 2: `docs/pr-s2-01-sv1.md` (tổng hợp thẻ `S2-01`, bảng 6 ảnh kiểm chứng `screenshots/sv1/s2-01/`).
- Xây dựng kịch bản chi tiết quay Video OBS 5–8 phút: `docs/obs-script-sv1.md` (gồm 4 phần chia mốc thời gian rõ ràng, chỉ đúng tên hàm & số dòng code thực tế, kèm 2 phương án Live-code chứng minh "làm lại được" và Checklist 6 điểm trước khi bấm Record).
- Thực hiện kiểm tra tương thích với nhánh `feat/sv3-admin` (`DATA_STATES`, `loadWithState`, `replace`, `remove` trong `js/api.js` và trường `semester` mới trong `db.json`) và chạy kiểm thử tích hợp End-to-End trực tiếp với **JSON Server thật (`npx json-server@0.17.4 --watch db.json --port 3000`)**.
- **Đảm bảo Zero Conflict:** Không sửa bất kỳ tệp nào của SV2 và SV3; `db.json` được khôi phục nguyên bản sạch sẽ sau khi kết thúc kiểm thử.

## 2. Kết quả Kiểm thử Tích hợp End-to-End (JSON Server `localhost:3000` + LocalStorage)

Môi trường kiểm thử: `npx json-server@0.17.4 --watch db.json --port 3000` + HTTP Server tĩnh (`127.0.0.1`) + Chrome Headless (`1440×900`, `768×900`, `375×812`).

| # | Màn hình / Kịch bản kiểm thử | Kết quả | Chi tiết xác minh thực tế |
|---|---|---|---|
| 1 | `index.html` | **PASS** | `#hero-matrix-canvas` vẽ sắc nét (`543×356px`), chuyển Sáng/Tối mượt, header tự đồng bộ tên `Lê Minh Khoa` & nút *Đăng xuất* sau khi đăng nhập. |
| 2 | `pages/login.html` | **PASS** | Chặn `student03` (`disabled`: *"Tài khoản này đã bị vô hiệu hóa..."*), chặn `teacher02` (`archived`: *"Tài khoản này đã được lưu trữ..."*), nút **Điền nhanh** `student01` đăng nhập thành công qua `mode=server` và chuyển hướng sang `student-dashboard.html`. |
| 3 | `pages/403.html` & `pages/404.html` | **PASS** | Đang đăng nhập `student01` truy cập `pages/admin-dashboard.html` → Role Guard tự động chuyển hướng sang `pages/403.html`; `pages/404.html` hiển thị mã lỗi `404` chuẩn font `JetBrains Mono`. |
| 4 | `pages/student-dashboard.html` | **PASS** | 4 KPI khớp dữ liệu `usr_03` (`projects=3`, `tasks=2 / 4`, `challenges=2`, `score=185`), Canvas tiến độ `280×280px` sắc nét, lật Flashcard 3D bằng phím `Enter` và nút `#flip-card-btn` hoạt động đúng, nút `#next-card-btn` tăng lên `2 / 8`, hiển thị đủ 4 huy hiệu `active`. |
| 5 | `pages/student-challenge-arena.html` | **PASS** | Đồng hồ `setInterval` đếm ngược thật (`05:00 → 04:59`), điền đủ 4 bước (`>= 10` ký tự/bước), gửi `POST /submissions` ghi trực tiếp vào `db.json` (tăng từ 9 lên 10 bản ghi), kiểm tra Trắc nghiệm nhanh hiện giải thích đúng; cơ chế `handleTimeout()` khóa `#challenge-fieldset` khi về `00:00`. |
| 6 | `pages/student-project.html` | **PASS** | Click `#node-s` trên `#stem-interdisciplinary-svg` lọc còn 1 nhiệm vụ môn Khoa học, bấm `#svg-reset-btn` hiện đủ 4 nhiệm vụ; tick hoàn thành `tsk_02` gửi `PATCH /tasks/tsk_02` và giữ nguyên trạng thái sau khi Reload trang. |
| 7 | `pages/student-submission.html` | **PASS** | Validation chặn nội dung `< 20` ký tự và URL sai giao thức (`ftp://...`); tạo mới `POST /submissions` tăng bản ghi lên 11; sửa/nộp lại `subm_02` gửi `PATCH /submissions/subm_02` lưu thẳng xuống `db.json`; hiển thị đủ điểm (`95`, `90`) và nhận xét từ `scores`. |
| 8 | Thanh `● DEMO`, Console & Responsive | **PASS** | `forceEmpty` hiển thị trạng thái *"Chưa có dữ liệu học tập"*, `forceError` hiển thị cảnh báo kèm nút **Thử lại**, `delayMs` hiển thị spinner tải; **0 lỗi JS Runtime**, **0 lỗi 404 tài nguyên**, **0 tràn ngang** trên `1440px`, `768px`, `375px`. |

## 3. Kiểm tra tương thích với nhánh `feat/sv3-admin`

- Đã đối chiếu `js/api.js` (thêm `DATA_STATES`, `toDataState`, `loadWithState`, `replace`, `remove`, `requestTimeoutMs`) và `db.json` (thêm trường `semester: "HK1"` trong `programConfig`).
- Cả 5 module JS của SV1 chỉ sử dụng các export ổn định (`getAll`, `getById`, `create`, `update`) và đọc có kiểm tra an toàn trên `programConfig` (`allowChallenges`, `defaultChallengeTime`) → **Tương thích 100%, không phát sinh lỗi khi hợp nhất nhánh**.

## 4. Liên kết Video OBS giảng giải (Điền sau khi quay xong)

- **Kịch bản chi tiết:** `docs/obs-script-sv1.md`
- **Link Video OBS (Google Drive / YouTube Unlisted):** `[SV1 dán link video 5–8 phút tại đây trước khi chốt thẻ Trello]`
