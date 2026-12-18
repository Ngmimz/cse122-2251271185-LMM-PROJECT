# Nội dung Pull Request S2-06

**Nhánh:** `feat/sv3-admin` vào `dev`

**Title:** `[S2-06] Quản trị Admin, chơi thử cho Khách và sửa lỗi các trang SV3`

## Đã làm

**Quản trị (thẻ S2-06)**
- Dashboard đếm số liệu thật từ dữ liệu: 4 ô chỉ số, biểu đồ, học kỳ hiện tại.
- Khóa, mở khóa tài khoản. Tài khoản bị khóa không đăng nhập được ở `login.html`.
- Cấu hình chương trình lưu năm học và học kỳ. Đổi năm học thì ngày bắt đầu, kết thúc tự dời theo.
- Thêm phân môn mới. Màu phân môn đổi ở đây có tác dụng trên trang Khách và Dashboard.

**Khách chơi thử thử thách**
- Làm đủ 4 bước ngay trong trang Xem trước thử thách, có đồng hồ, gợi ý và nút quay lại bước trước.
- Không cần tài khoản, không lưu bài, không tính điểm, không gọi API.
- Admin tắt "Cho phép Khách xem trước" thì Khách cũng không chơi thử được.

**`js/api.js`**
- Khai báo 9 trạng thái dữ liệu (`DATA_STATES`), thêm `loadWithState()` và `toDataState()`.
- Thêm `replace()` (PUT) và `remove()` (DELETE, chỉ cho `tasks` và `notifications`).
- Khi JSON Server bật, dữ liệu được chép sang LocalStorage để hai nơi khớp nhau.

**Lỗi đã sửa**
- Chạy JSON Server cùng Live Server thì trang tự tải lại giữa chừng.
- Tài khoản Khách đã đăng nhập không mở được Hồ sơ và Cài đặt.
- Đặt được mật khẩu toàn dấu cách rồi không đăng nhập lại được.
- Một tài khoản thiếu email làm nút tạo tài khoản không chạy.
- Bản ghi thiếu ngày tạo làm Dashboard đếm thiếu.
- Bấm đúp tạo ra hai huy hiệu.
- Chữ dài không có dấu cách làm vỡ khung; header của Khách tràn ngang trên điện thoại nhỏ.

## Thay đổi ở tệp dùng chung (cần SV1, SV2 xem)

- `js/api.js`: chỉ thêm hàm mới. `getAll`, `getById`, `create`, `update`, `softDelete` dùng như trước.
- `db.json`, `js/seed-data.js`: thêm trường `semester` trong `programConfig`. Không tăng `DB_VERSION`, dữ liệu thử của mọi người được giữ.
- `css/style.css`: thêm 1 dòng, tên dài trên header được cắt bằng dấu ba chấm.
- `css/responsive.css`: chỉ sửa trong vùng SV3.
- `.vscode/settings.json` (gốc repo và `FINAL SOURCE PROJECT/`): Live Server bỏ qua `db.json`.
- `README.md`: cập nhật cách chạy, hàm API và quy ước nhánh.

Không sửa `main.js`, `auth.js` và các trang của SV1, SV2.

## Cách kiểm tra

1. Mở bằng Live Server, đăng nhập `admin01` / `123456`, ghi lại 4 chỉ số trên Dashboard.
2. Vào **Quản lý người dùng**, khóa `student01`. Mở lại Dashboard: số học sinh hoạt động giảm 1.
3. Đăng xuất, đăng nhập `student01` / `123456`: bị chặn và báo tài khoản đã bị vô hiệu hóa.
4. Đăng nhập lại `admin01`, mở khóa `student01`.
5. Vào **Cấu hình chương trình**, đổi năm học và học kỳ, bấm Lưu rồi tải lại trang: giá trị vẫn giữ.
6. Đăng xuất, mở `pages/visitor-challenge-preview.html`, bấm **Chơi thử (không lưu điểm)** và làm đủ 4 bước.

## Ảnh kiểm chứng (`screenshots/sv3/s2-06/`)

| Ảnh | Nội dung |
|---|---|
| `1-dashboard-so-lieu.png` | Số liệu thật trên Dashboard |
| `2-admin-khoa-tai-khoan.png` | Admin khóa `student01` |
| `3-login-bi-chan.png` | `student01` bị chặn ở trang đăng nhập (ảnh thẻ Trello yêu cầu) |
| `4-mo-khoa-dang-nhap-lai.png` | Mở khóa xong đăng nhập lại được |
| `5-luu-nam-hoc-hoc-ky.png` | Lưu năm học và học kỳ |
| `6-khach-choi-thu.png` | Khách đang chơi thử |
| `7-khach-choi-thu-ket-qua.png` | Kết quả chơi thử, ghi rõ không lưu bài và không tính điểm |

## Đã kiểm thử

- Chạy các chức năng của 8 trang SV3 trên Chrome và Edge, với LocalStorage và với máy chủ giả lập JSON Server.
- Bố cục ở 1440px, 1024px, 768px và 375px, nền sáng và nền tối.
- Các trang của SV1 vẫn chạy với `api.js` mới.

## Giới hạn đã biết

- Chưa thử với JSON Server thật, Firefox, Safari và điện thoại thật.
- Liên kết tới `register`, `forgot-password`, `notifications` và `teacher-*` báo 404 cho tới khi PR của SV2 được merge.
- Khi JSON Server tắt, Console có một dòng `ERR_CONNECTION_REFUSED` ở lần mở tab đầu tiên.

## Danh sách commit

1. `feat(sv3): thêm trường học kỳ vào db.json và seed-data`
2. `feat(sv3): bổ sung 9 trạng thái, PUT, DELETE và đồng bộ LocalStorage cho api.js`
3. `feat(sv3): lưu học kỳ và thêm phân môn ở trang Cấu hình`
4. `feat(sv3): dashboard đếm đúng số liệu và hiện học kỳ`
5. `fix(sv3): sửa khóa hàng loạt và thêm tài khoản ở Quản lý người dùng`
6. `fix(sv3): mở Hồ sơ và Cài đặt cho tài khoản Khách, chặn mật khẩu toàn dấu cách`
7. `style(sv3): chữ dài không làm vỡ khung, header của Khách vừa màn hình nhỏ`
8. `feat(sv3): cho Khách chơi thử thử thách, trang Khách theo màu phân môn`
9. `docs(sv3): cập nhật README, cấu hình Live Server, nội dung PR và ảnh kiểm chứng S2-06`
