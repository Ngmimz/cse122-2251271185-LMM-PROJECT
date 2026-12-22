# Nội dung Pull Request S3-02 (SV3)

**Nhánh:** `fix/sv3-bugs` vào `dev`

**Title:** `[S3-02] Sửa lỗi phần SV3 và sổ lỗi kiểm thử chéo`

## Đã làm

- **Console sạch khi không bật JSON Server:** trước đây 22/24 trang có một dòng đỏ `ERR_CONNECTION_REFUSED`. `js/api.js` giờ dò server trong Web Worker (`js/api-probe.js`). Các hàm của `api.js` mà trang khác đang gọi không đổi.
- **Phân môn của dự án:** Dashboard Admin và trang Khách tính cả phân môn Giáo viên đã chọn, không chỉ phân môn của từng nhiệm vụ.
- **Điểm trung bình** ở Dashboard Admin chỉ tính bài đã đạt, khớp với trang Chấm bài.
- **Không mất dữ liệu khi dùng JSON Server:** chạy với `--watch`, JSON Server tự khởi động lại khi web ghi nhiều bản ghi liền nhau, dữ liệu bị rơi mà web không báo. `js/api.js` giờ xếp hàng các lần ghi và gửi lại khi mất kết nối.
- **Firefox nhận ra JSON Server:** trước đây lần dò đầu tiên trên Windows thường quá giờ, nên Firefox bỏ qua server và dùng localStorage.
- **Điện thoại:** thông báo không còn che nút Lưu của hộp thoại; hộp thoại dài không còn cao quá vùng nhìn thấy khi thanh công cụ Safari đang hiện (đo bằng mô phỏng). Form Thêm người dùng nhận tên đăng nhập do bàn phím tự viết hoa, nút DEMO không còn đè lên hộp thoại, iPhone không làm mờ ô bị khóa, ô chọn ngày không tràn khung. Bấm lưu khi thiếu dữ liệu thì màn hình cuộn tới ô báo lỗi.
- **README:** thêm các tệp mới, sửa hướng dẫn về Console, `DB_VERSION` và lệnh chạy JSON Server (bỏ `--watch`).
- **Sổ lỗi** `docs/so-loi-s3-02-sv3.md`: 18 lỗi phần SV1, 17 lỗi phần SV2, 13 lỗi phần SV3 đã sửa và 5 việc cần nhóm quyết định.

PR này không sửa tệp của SV1 và SV2.

## Cần SV1 và SV2 xem trước khi gộp `dev` vào `main`

Có 6 lỗi nặng trong sổ lỗi:

- **SV1-01, SV1-02, SV1-18:** SV3 có bản vá chạy thử đạt, gửi riêng cho SV1. SV1-18 là lỗi mới tìm ngày 23/12: đăng xuất rồi bấm Quay lại vẫn dùng được trang quản trị. Nếu đã chạy bản vá ngày 22/12 thì chỉ cần thêm 3 dòng ghi trong sổ lỗi.
- **SV2-01, SV2-02, SV2-03:** SV2 đã sửa ở PR #12.

## Đã kiểm tra

- Chrome và Firefox 162: 24/24 trang không có lỗi hay cảnh báo trong Console, cả khi JSON Server tắt và bật.
- Kịch bản Học sinh, Giáo viên, Quản trị viên chạy trọn vẹn trên Chrome, Firefox và WebKit (nhân của Safari), cả khi lưu bằng localStorage và khi chạy JSON Server 0.17.4 thật, có và không có `--watch`.
- WebKit, khung iPhone 15 và iPhone SE: 24/24 trang không tràn ngang, dùng được chỉ bằng thao tác chạm. Khung Pixel 7 trên Chrome cũng mở đủ 24 trang không lỗi.
- iPhone thật (iOS 26, Chrome): 24/24 trang không có lỗi code, không tràn ngang. Lần chạy đầu tìm ra SV3-12 và SV3-13. Sau khi sửa, chạy lại trên iPhone đạt 24/24 trang; riêng SV3-13 chưa thử lại đúng lúc bàn phím đang mở.
- Mở 24 trang bằng cả 5 vai trò, quét 97 đường dẫn nội bộ: không có link hỏng.
- Các chức năng của 8 trang SV3 vẫn chạy như trước, không tràn ngang từ 320px đến 1920px.

## Ảnh kiểm chứng (`screenshots/sv3/s3-02/`)

| Ảnh | Các trang |
|---|---|
| `console-1-trang-chung.png` | index, login, register, forgot-password, 403, 404 |
| `console-2-khach-va-tai-khoan.png` | 3 trang Khách, profile, settings, notifications |
| `console-3-hoc-sinh-va-giao-vien.png` | 4 trang Học sinh, teacher-dashboard, teacher-project-design |
| `console-4-giao-vien-va-quan-tri.png` | 3 trang Giáo viên còn lại, 3 trang Admin |

Mỗi tấm ghép 6 ảnh chụp DevTools của Chrome, web chạy bằng Live Server. Dòng "Live reload enabled." là của Live Server. Hai mục "issues" màu xanh ở trang Đăng ký là gợi ý của Chrome về tên ô nhập, không phải lỗi Console.

## Giới hạn đã biết

- Trên WebKit, mỗi tab có một dòng đỏ khi JSON Server tắt. Chức năng không bị ảnh hưởng.
- Chưa thử bằng ứng dụng Safari và điện thoại Android thật.
