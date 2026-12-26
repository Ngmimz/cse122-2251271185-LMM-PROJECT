# Kịch bản Quay Video OBS Giảng Giải — SV1 (Bước 10 · 5–8 phút)

**Dự án:** StemQuest – Hệ thống hỗ trợ giảng dạy và học tập STEM tích hợp (`CSE122 · BTL-36`)  
**Thành viên trình bày:** SV1 (Phụ trách 4 trang Dùng chung + 4 trang Học sinh & 5 module JS)  
**Thời lượng mục tiêu:** 6 phút 30 giây – 8 phút (màn hình Full HD + webcam góc dưới phải)

---

## Phần 1 (00:00 – 02:30) · Demo luồng Học sinh chạy thật trên trình duyệt

> **Lời mở đầu (~15s):**  
> *"Xin chào thầy/cô và các bạn. Em là [Họ tên], phụ trách vai trò SV1 – Cổng Học sinh và Điều hướng lõi của dự án StemQuest (CSE122 · BTL-36). Sau đây em xin demo trực tiếp luồng nghiệp vụ của 8 trang mình phụ trách, giải thích các đoạn code trọng tâm và thực hiện live-code trực tiếp."*

1. **00:15 – 00:45 · `index.html` & `pages/login.html` (Xác thực & Chặn tài khoản khóa):**
   - Mở `index.html` trên Live Server: di chuột nhẹ qua khối Canvas chữ STEM ghép từ ma trận điểm ảnh halftone (`#hero-matrix-canvas`), bấm nút chuyển Sáng/Tối ở góc phải để thấy Canvas tự vẽ lại theo theme.
   - Bấm **Đăng nhập** → vào `pages/login.html`.
   - Gõ thử `student03` / `123456` rồi bấm **Đăng nhập** → chỉ rõ thông báo lỗi đỏ *"Tài khoản này đã bị vô hiệu hóa"* (kiểm chứng chặn tài khoản `disabled`).
   - Bấm nút **Điền nhanh** ở dòng `student01` → form tự điền `student01 / 123456` → bấm **Đăng nhập** → hệ thống chuyển thẳng vào `pages/student-dashboard.html`.

2. **00:45 – 01:15 · `pages/student-dashboard.html` (KPI, Canvas 2D, Flashcard 3D & Dark Mode):**
   - Chỉ 4 ô KPI thực tính cho `student01` (`usr_03`): 3 dự án, 2/4 nhiệm vụ, 2 thử thách đã giải, 185 điểm.
   - Chỉ biểu đồ vòng tròn tiến độ (`#student-progress-canvas`) hiển thị `50%` kèm chú thích đóng góp 4 môn `S-T-E-M`.
   - Bấm **Lật thẻ** (hoặc nhấn phím `Enter` trên thẻ Flashcard) để trình diễn hiệu ứng lật 3D sang mặt sau giải thích, bấm **Thẻ tiếp theo** để thấy bộ đếm chuyển `2 / 8`.
   - Bấm nút chuyển **Dark Mode** trên thanh header để thấy toàn bộ trang và biểu đồ Canvas tự thích ứng màu tối, sau đó chuyển lại Light Mode.

3. **01:15 – 01:45 · `pages/student-challenge-arena.html` (Đồng hồ đếm ngược 4 bước & Trắc nghiệm nhanh):**
   - Chọn thử thách *Vì sao đá nổi trên nước?*, bấm **Bắt đầu thử thách** → chỉ đồng hồ `05:00` bắt đầu chạy đếm ngược từng giây (`04:59`, `04:58`...) và `#challenge-fieldset` mở khóa.
   - Bấm **Hiện gợi ý** để xem gợi ý bước 1, nhập nhanh 4 bước (*Quan sát → Giả thuyết → Thực hiện → Kết luận*, mỗi bước `>= 10` ký tự) → bấm **Nộp bài thử thách** → hiện kết quả nộp bài + mã `subm_*` và Toast xanh.
   - Kéo xuống khung **Trắc nghiệm nhanh**, chọn 1 đáp án → bấm **Kiểm tra đáp án** để hiện tô màu Đúng/Sai kèm lời giải thích khoa học.

4. **01:45 – 02:10 · `pages/student-project.html` (Sơ đồ SVG liên môn & Tick hoàn thành nhiệm vụ):**
   - Chỉ sơ đồ SVG trung tâm *Bộ lọc nước mini* nối 4 nút `S – T – E – M`.
   - Click vào nút `S – Khoa học` (hoặc `M – Toán học`) để thấy nhánh SVG sáng nổi, các nhánh khác mờ đi và bảng nhiệm vụ bên dưới tự lọc theo đúng phân môn. Bấm **Bỏ lọc môn** để hiện lại đủ 4 nhiệm vụ.
   - Tick vào checkbox của nhiệm vụ *Tính thể tích các lớp vật liệu lọc* (`tsk_02`) → bộ đếm góc phải nhảy từ `1 / 4 hoàn thành` lên `2 / 4 hoàn thành` và badge chuyển sang **Hoàn thành**.

5. **02:10 – 02:30 · `pages/student-submission.html` (Nộp sản phẩm mới & Lịch sử nộp bài):**
   - Chọn dự án *Bộ lọc nước mini* trong `<select id="targetId">`, nhập mô tả báo cáo `>= 20` ký tự và URL minh chứng `https://drive.google.com/...` → bấm **Nộp bài**.
   - Chỉ bảng **Lịch sử bài đã nộp** tự động thêm dòng mới ở đầu bảng với trạng thái **Đang chờ**, bên cạnh các bài đã chấm có điểm (`95`, `90`) và nhận xét của giáo viên.

---

## Phần 2 (02:30 – 05:30) · Giải thích Mã nguồn Trọng tâm trên VS Code

Mở sẵn 3 tệp sau trong VS Code và thuyết minh theo đúng tên hàm & số dòng thực tế:

### 1. Đồng hồ đếm ngược & Tự khóa khi hết giờ (`js/modules/student-arena.js`)
- **`formatTimer(totalSeconds)` (dòng 116–121):** Chuyển số giây sang định dạng `MM:SS` (`padStart(2, '0')`).
- **`syncTimerDisplay()` (dòng 198–214):** Cập nhật `#challenge-timer`, tự đổi class `.is-warning` (màu cam khi `<= 60s`) và `.is-expired` (màu đỏ nhấp nháy khi `<= 15s` hoặc hết giờ).
- **`startChallenge()` (dòng 387–419):** Mở khóa `#challenge-fieldset`, đặt lại 4 bước và gọi `runCountdown()`.
- **`runCountdown()` (dòng 422–438):** Xóa bộ đếm cũ, tính mốc `deadline = Date.now() + arenaState.remainingSec * 1000` để đếm theo giờ thực (không bị trôi khi tab ẩn); khi `remainingSec <= 0` gọi ngay `handleTimeout()`.
- **`handleTimeout()` (dòng 366–385):** Gọi `stopCountdown()` (`clearInterval`), khóa cứng `#challenge-fieldset.disabled = true`, đổi nhãn trạng thái sang **Hết giờ** (`.badge-rejected`) và hiện nút **Thử lại** nằm ngoài `fieldset` để học sinh làm lại từ Bước 1.

### 2. Vẽ biểu đồ vòng tròn tiến độ Canvas 2D (`js/modules/student-dashboard.js`)
- **`drawProgressCanvas(metrics)` (dòng 119–229):**
  - Xử lý màn hình sắc nét Retina bằng `const dpr = Math.min(window.devicePixelRatio || 1, 2)` và `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` (dòng 126–132).
  - Đọc trực tiếp biến màu CSS `:root` qua `readToken('--stem-s/t/e/m')` và `--primary` (dòng 142–152), đồng thời lắng nghe sự kiện `themechange` (dòng 529) để tự vẽ lại khi bật/tắt Dark Mode.
  - Vẽ vòng cung ngoài phân đoạn theo danh sách phân môn động (`S – T – E – M` và phân môn mở rộng do Admin thêm, dòng 174–190) và vẽ con số phần trăm ở tâm bằng font `JetBrains Mono` (dòng 215–228).

### 3. Tương tác Sơ đồ SVG Liên môn & Cập nhật `tasks` (`js/modules/student-project.js`)
- **`bindProjectEvents()` (dòng 344–385):** Gắn đồng thời sự kiện `click` và bàn phím `Enter` / `Space` cho 4 nút `.st-svg-node` (`#node-s`, `#node-t`, `#node-e`, `#node-m`), đọc thuộc tính `node.dataset.subject` để bật/tắt `projectState.activeSubjectFilter` (đồng bộ cùng thanh phân môn mở rộng `renderExtraSubjectFilters()` dòng 73–124).
- **`syncSvgVisualState()` (dòng 127–169):** Đồng bộ class `.is-active` / `.is-dim` và `aria-pressed` trên cả nút SVG, đường nối `.st-svg-links line` và các nút phân môn mở rộng, cập nhật dòng chú thích `#svg-filter-note`.
- **`handleTaskToggle(taskId, checked, checkboxEl)` (dòng 303–341):** Kiểm tra quyền sở hữu nhiệm vụ và trạng thái dự án đang mở, sau đó gọi `await update('tasks', taskId, { status: checked ? 'completed' : 'in_progress' })` qua `js/api.js` (tự ghi lên JSON Server nếu bật hoặc fallback LocalStorage), rồi vẽ lại bảng và hiện Toast xác nhận.

---

## Phần 3 (05:30 – 07:30) · Chứng minh "Làm lại được" (Live-code trực tiếp)

Chọn **1 trong 2 phương án** dưới đây (thao tác chỉ mất 30–45 giây, an toàn 100%):

### Phương án A (Khuyên dùng) — Thêm 1 thẻ Flashcard mới vào `js/modules/student-dashboard.js`
1. Mở tệp `js/modules/student-dashboard.js`, kéo tới dòng **71** (cuối mảng `STEM_FLASHCARDS`, ngay trước dấu `];` ở dòng 72).
2. Thêm dấu phẩy `,` sau dấu `}` ở dòng 71 và dán đoạn code sau vào dòng 72:
   ```js
   ,
   {
     code: 'T',
     subjectName: 'Công nghệ',
     question: 'Pin mặt trời 6V trong dự án Xe năng lượng mặt trời chuyển hóa dạng năng lượng nào?',
     answer: 'Tế bào quang điện chuyển hóa trực tiếp quang năng từ ánh sáng mặt trời thành điện năng (dòng điện một chiều DC) để cấp cho động cơ quay bánh xe.'
   }
   ```
3. Bấm `Ctrl + S` lưu tệp → quay sang trình duyệt mở `pages/student-dashboard.html` và nhấn `F5` (Reload).
4. **Kết quả minh chứng:** Bộ đếm thẻ Flashcard tăng ngay từ `1 / 8` lên **`1 / 9`**; bấm **Thẻ tiếp theo** đến thẻ thứ 9 và bấm **Lật thẻ** để thấy câu hỏi & lời giải thích mới vừa code hiển thị hoạt động thật.

### Phương án B (Dự phòng) — Đổi ngưỡng Validation độ dài báo cáo trong `js/modules/student-submission.js`
1. Mở tệp `js/modules/student-submission.js`, kéo tới **dòng 351–353**:
   ```js
   : content.length < 20
     ? `Nội dung báo cáo cần tối thiểu 20 ký tự (hiện có ${content.length} ký tự).`
   ```
2. Đổi số `20` thành **`30`** ở cả điều kiện `content.length < 30` lẫn chuỗi thông báo lỗi `tối thiểu 30 ký tự`.
3. Lưu tệp (`Ctrl + S`) → Reload `pages/student-submission.html` → thử nhập một chuỗi dài 22 ký tự và bấm **Nộp bài**.
4. **Kết quả minh chứng:** Biểu mẫu chặn lại và hiển thị đúng thông báo mới *"Nội dung báo cáo cần tối thiểu 30 ký tự (hiện có 22 ký tự)."*.

---

## Phần 4 (07:30 – 08:00) · Tổng kết & Checklist trước khi bấm Record OBS

> **Lời kết (~20s):**  
> *"Như vậy em đã hoàn thành demo toàn bộ 8 màn hình thuộc phạm vi SV1, giải thích cơ chế Canvas 2D, đồng hồ đếm ngược 4 bước, sơ đồ SVG liên môn và chứng minh khả năng chỉnh sửa trực tiếp trên mã nguồn. Cảm ơn thầy/cô đã lắng nghe!"*

### Checklist 6 điểm kiểm tra trước khi bấm `Start Recording` trên OBS
- [ ] **VS Code:** Phóng to cỡ chữ lên `16px–18px` (`Ctrl + +`), đóng các tab không liên quan, mở sẵn 3 tệp `student-arena.js`, `student-dashboard.js`, `student-project.js`.
- [ ] **Dữ liệu sạch:** Bấm nút `● DEMO` góc dưới trái → chọn **Nạp lại dữ liệu mẫu**, kiểm tra `forceError = tắt`, `forceEmpty = tắt`, `Độ trễ (delayMs) = 0 ms`.
- [ ] **Máy chủ chạy ổn định:** Chạy sẵn Live Server (và chạy thêm `npx json-server@0.17.4 db.json --port 3000` nếu muốn minh họa lưu trực tiếp vào `db.json`, không dùng `--watch`).
- [ ] **Trình duyệt sạch:** Đóng các tab cá nhân, bật chế độ zoom `100%`, đảm bảo DevTools Console không có lỗi đỏ.
- [ ] **Âm thanh & Webcam:** Bật webcam khung nhỏ góc dưới phải (không che nút `● DEMO` ở góc dưới trái), thử thu âm 5 giây kiểm tra mic rõ tiếng, không rè.
- [ ] **Ẩn thông báo máy tính:** Bật chế độ *Do Not Disturb / Focus Assist* trên Windows để tránh thông báo Zalo/Discord bật lên giữa video.
