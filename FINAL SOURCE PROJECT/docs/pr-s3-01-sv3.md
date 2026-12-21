# Nội dung Pull Request S3-01 (SV3)

**Nhánh:** `feat/sv3-responsive` vào `dev`

**Title:** `[S3-01] Responsive 8 trang SV3 ở 375px và 768px`

## Đã làm

Chỉ sửa trong **vùng SV3** của `css/responsive.css`:

- Danh sách người dùng và huy hiệu: xếp 2 cột ở 768px, 1 cột ở 375px.
- Bộ lọc người dùng: ô tìm kiếm một hàng, 3 ô chọn chung một hàng ở 768px.
- Khối "Trạng thái hệ thống" trên điện thoại: nhãn và giá trị nằm cùng hàng.
- Hai ô ngày bắt đầu, kết thúc không còn dính sát nhau.
- Ô nhập dùng chữ 16px để iPhone không tự phóng to trang khi chạm.
- Nút cao tối thiểu 40px, ô chọn 24px để dễ bấm bằng ngón tay.

Các luật mới giới hạn trong trang SV3 (`body[data-page]` hoặc id riêng), không ảnh hưởng trang của SV1, SV2.

## Đã kiểm tra (Chrome, giả lập kích thước)

- 8 trang ở 375px, 768px, 820px, 1024px: không tràn ngang.
- Menu mobile mở, đóng và chuyển trang được.
- Bảng: dạng thẻ từ 768px trở xuống; từ 769px bảng rộng cuộn ngang trong khung, trang không bị kéo theo.
- Các chức năng của 8 trang vẫn chạy như trước.

## Ảnh kiểm chứng (`screenshots/sv3/s3-01/`)

| Ảnh | Nội dung |
|---|---|
| `1-dashboard-375.png`, `2-dashboard-bieu-do-375.png` | Dashboard ở 375×812 |
| `3-menu-mobile-375.png` | Menu mobile đang mở |
| `4-quan-ly-nguoi-dung-375.png` | Quản lý người dùng ở 375×812 |
| `5-cau-hinh-375.png` | Cấu hình chương trình ở 375×812 |
| `6-khach-choi-thu-375.png` | Khách chơi thử ở 375×812 |
| `7-quan-ly-nguoi-dung-768.png`, `8-dashboard-768.png` | Hai trang Admin ở 768×1024 |
| `9-bang-cuon-ngang-820.png` | Bảng cuộn ngang trong khung |

## Giới hạn đã biết

- Chưa thử trên điện thoại thật.
