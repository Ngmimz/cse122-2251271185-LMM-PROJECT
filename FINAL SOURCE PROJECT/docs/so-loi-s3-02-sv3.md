# Sổ lỗi kiểm thử chéo S3-02 (SV3)

- **Bản đã thử:** nhánh `dev`, commit `3eacc61`, ngày 22/12/2026, thử thêm phần điện thoại ngày 23/12/2026. Số dòng code bên dưới ghi theo bản này.
- **Người thử:** SV3. Theo kế hoạch, SV3 thử luồng của SV1; phần của SV2 được thử thêm.
- **Cách thử:** mở web trên Chrome với dữ liệu mẫu, thao tác như người dùng và theo dõi Console. Sau đó chạy lại trên Firefox, trên nhân Safari (WebKit) và với JSON Server thật.

| Phần | Số lỗi | Tình trạng |
|---|---|---|
| SV1 | 18 | Chưa sửa trên `dev`. 16 lỗi có bản vá chạy thử đạt |
| SV2 | 17 | Chưa sửa trên `dev`. SV2 đã sửa 3 lỗi nặng ở [PR #12](https://github.com/Ngmimz/cse122-2251271185-LMM-PROJECT/pull/12), 12 lỗi nữa có bản vá chạy thử đạt |
| SV3 | 13 | Đã sửa trên nhánh `fix/sv3-bugs` |
| Cần cả nhóm quyết định | 5 | Chưa ai sửa |

SV3 không sửa tệp của SV1 và SV2. "Có bản vá" nghĩa là SV3 đã sửa thử trên một bản sao riêng và chạy lại thấy đạt. Chủ trang lấy tệp `va-loi-sv1.patch` hoặc `va-loi-sv2.patch` từ SV3, xem lại rồi tự commit. Bản vá của SV2 chạy trên nhánh `fix/sv2-review-bugs` của PR #12.

**Mức độ:** *Nặng* là mất dữ liệu, kẹt việc hoặc lỗ hổng bảo mật. *Vừa* là chạy sai nhưng vẫn đi tiếp được. *Nhẹ* là sai hiển thị hoặc ít gặp.

## 1. Phần SV1: Học sinh, đăng nhập, khung trang

| Mã | Mức | Lỗi và cách gặp lại | Vị trí | Bản vá |
|---|---|---|---|---|
| SV1-01 ([#9](https://github.com/Ngmimz/cse122-2251271185-LMM-PROJECT/issues/9)) | Nặng | **Đấu trường: nộp lỗi một lần là không nộp lại được.** Làm đủ 4 bước, bật lỗi giả lập trong Console (lệnh có ở issue #9), bấm Nộp bài thì trang báo lỗi. Tắt lỗi giả lập rồi bấm Nộp bài lần nữa: không có gì xảy ra, đồng hồ đứng yên. Khi localStorage đầy cũng bị như vậy. | `student-arena.js:558-561`, `613-617` | Có |
| SV1-02 ([#10](https://github.com/Ngmimz/cse122-2251271185-LMM-PROJECT/issues/10)) | Nặng | **Bài vừa được chấm bị đưa về "Đang chờ".** Học sinh đang mở Sửa bài, Giáo viên chấm xong bài đó ở tab khác, học sinh bấm lưu. | `student-submission.js:372-379` | Có |
| SV1-03 ([#11](https://github.com/Ngmimz/cse122-2251271185-LMM-PROJECT/issues/11)) | Vừa | **Học sinh tick được nhiệm vụ của bạn khác.** Đăng nhập `student01`, mở dự án "Bộ lọc nước mini", tick nhiệm vụ "Lắp ráp và thử nghiệm bộ lọc" của Phạm Thu Hà. Nhiệm vụ của dự án đã kết thúc cũng tick được. | `student-project.js:190-198` | Có |
| SV1-04 | Vừa | **Đấu trường: nút "Thử lại" hiện ra nhưng bấm không được**, cả khi hết giờ lẫn khi nộp xong. Nút nằm trong `fieldset` đang bị khóa. | `student-challenge-arena.html:105`, `student-arena.js:371,380` | Có |
| SV1-05 | Vừa | **Đấu trường: mất bài đang làm mà không hỏi lại.** Bắt đầu thử thách, gõ câu trả lời, đổi sang thử thách khác hoặc rời trang. | `student-arena.js:513-515` | Có |
| SV1-06 | Vừa | **Bài nộp từ Đấu trường không sửa được.** Form bắt buộc có link, trong khi bài Đấu trường không có link. | `student-submission.js:348` | Có |
| SV1-07 | Vừa | **Học sinh thấy dự án nháp.** Giáo viên lưu dự án ở trạng thái "Bản nháp chờ duyệt", dự án vẫn hiện ở trang Dự án của Học sinh. | `student-project.js:320`, `student-dashboard.js:377` | Có |
| SV1-08 | Vừa | **Vẫn nộp được thử thách đã tắt.** Admin tắt "Bật thử thách" hoặc tắt một phân môn, trang Nộp bài vẫn cho chọn thử thách đó. | `student-submission.js:152` | Có |
| SV1-09 | Vừa | **Khách đã đăng nhập không có nút Đăng xuất.** Đăng nhập `guest01`: menu bên thiếu Cài đặt và Đăng xuất, bấm chuông thì ra trang 403. | `main.js:421`, `449` | Có |
| SV1-10 | Vừa | **Đăng nhập xong ra trang 403.** Chưa đăng nhập, mở link trang Admin, rồi đăng nhập bằng `student01`. | `auth.js:33-50` | Có |
| SV1-11 | Nhẹ | Đồng hồ Đấu trường chạy chậm khi trình duyệt tạm dừng tab: 7 giây thật chỉ trừ 2 giây. | `student-arena.js:418` | Có |
| SV1-12 | Nhẹ | Chuông có 2 chấm đỏ chồng nhau ở trang Thông báo, do hai tệp cùng thêm. | `main.js:641-643`, `notifications.js:67-72` | Có |
| SV1-13 | Nhẹ | Bảng DEMO ghi nguồn dữ liệu "Chưa xác định" ở trang mở đầu tiên. | `main.js:546` | Có |
| SV1-14 | Nhẹ | Huy hiệu Admin tạo với biểu tượng "Ngôi sao" hiện thành bóng đèn ở trang Học sinh. | `student-dashboard.js:75`, `300` | Có |
| SV1-15 | Nhẹ | Trang chủ: bấm Đăng xuất là thoát ngay, không hỏi lại như các trang khác. Mô tả ảnh cho trình đọc màn hình vẫn ghi "núi" dù hình đã là chữ STEM. | `auth.js:86`, `index.html:51` | Có |
| SV1-16 | Nhẹ | Phân môn Admin thêm mới không có trong sơ đồ dự án và chú giải tiến độ của Học sinh. | `student-project.html:80-93`, `student-dashboard.js:205-217` | Chưa |
| SV1-17 | Nhẹ | Chọn cỡ chữ Lớn: trang Học sinh, Đăng nhập, Trang chủ nháy cỡ chữ khi mở, vì đoạn script trong `<head>` chỉ đặt giao diện sáng hoặc tối. | `<head>` của `student-*.html`, `login.html`, `index.html`, `403.html`, `404.html` | Chưa |
| SV1-18 | Nặng | **Đăng xuất rồi bấm Quay lại vẫn dùng được trang quản trị.** Đăng nhập `admin01`, mở Quản lý người dùng, đăng xuất, bấm nút Quay lại của trình duyệt: trang cũ hiện lại từ bộ nhớ và vẫn tạo được tài khoản Quản trị viên mới. Gặp trên Chrome máy tính, cả khi mở bằng Live Server, và trên iPhone thật. | `main.js:664-679` | Có |

**SV1-18** có trong `va-loi-sv1.patch` bản ngày 23/12. Nếu đã chạy bản ngày 22/12 thì chỉ cần thêm 3 dòng này vào `initApp()` trong `js/main.js`, ngay trên dòng `if (pageTitle)`. Trang chỉ tải lại khi người đăng nhập đã đổi, nên chữ đang gõ dở không bị mất.

```js
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && getCurrentUser()?.id !== user?.id) window.location.reload();
  });
```

## 2. Phần SV2: Giáo viên, bảng xếp hạng, đăng ký, thông báo

| Mã | Mức | Lỗi và cách gặp lại | Vị trí | Bản vá |
|---|---|---|---|---|
| SV2-01 | Nặng | **Sửa dự án làm mất hạn của mọi nhiệm vụ.** Mở "Bộ lọc nước mini", bấm Sửa rồi Lưu, không đổi gì: cả 4 hạn nhiệm vụ thành trống. | `teacher-projects.js:455` | [PR #12](https://github.com/Ngmimz/cse122-2251271185-LMM-PROJECT/pull/12) |
| SV2-02 | Nặng | **Bảng xếp hạng chạy mã lạ (XSS).** Đăng ký tài khoản có họ tên chứa thẻ HTML. Khi tài khoản đó có điểm, Giáo viên rê chuột lên biểu đồ là mã chạy. | `leaderboard.js:453-458` | [PR #12](https://github.com/Ngmimz/cse122-2251271185-LMM-PROJECT/pull/12) |
| SV2-03 | Nặng | **Nhiệm vụ bị giao nhầm người.** Chọn "Chưa chỉ định cụ thể" thì vẫn giao cho Lê Minh Khoa. Sửa rồi Lưu dự án "Vườn rau thủy canh tự động": nhiệm vụ của Hoàng Gia Bảo (tài khoản đang bị khóa) cũng chuyển sang Lê Minh Khoa. | `teacher-projects.js:453` | [PR #12](https://github.com/Ngmimz/cse122-2251271185-LMM-PROJECT/pull/12) |
| SV2-04 | Vừa | **Sửa thử thách làm mất "Mục tiêu" gốc.** Bấm Sửa rồi Lưu, không đổi gì: Mục tiêu bị thay bằng Mô tả. | `teacher-challenges.js:266` | Có |
| SV2-05 | Vừa | **Phân môn mới không dùng được ở trang Giáo viên.** Phân môn Admin thêm không có trong form. Thử thách thuộc môn đó (thêm thẳng trong `db.json`), bấm Sửa rồi Lưu thì bị chuyển sang môn S. | `teacher-challenges.js:88,261`, `teacher-projects.js:84-87` | Có |
| SV2-06 | Vừa | **Thao tác nhầm lên thông báo của người khác.** Chọn "Toàn hệ thống" rồi bấm "Đánh dấu tất cả đã đọc": thông báo của mọi người thành đã đọc. Giáo viên còn lưu trữ, xóa được thông báo của người khác. | `notifications.js:219`, `243-280` | Có |
| SV2-07 | Vừa | **Học sinh đã lưu trữ vẫn nằm trong bảng xếp hạng.** Admin bấm Xem ở dòng `student01` rồi bấm Lưu trữ: Lê Minh Khoa vẫn đứng đầu bảng xếp hạng. | `leaderboard.js:113-129` | Có |
| SV2-08 | Vừa | **Nhận mật khẩu toàn dấu cách** khi đăng ký và khi đặt lại, sau đó không đăng nhập được. | `register-reset.js:82`, `260` | Có |
| SV2-09 | Vừa | **Ô nhận xét điền sẵn "Đang chờ chấm."** ở bài `subm_05`. Bấm lưu là gửi nguyên câu đó cho học sinh. | `teacher-grading.js:75`, `155` | Có |
| SV2-10 | Nhẹ | Thông báo dự án mới chỉ gửi tối đa 12 học sinh, trong khi có 13 em đang hoạt động. Lỗi lộ ra sau khi sửa SV2-03. | `teacher-projects.js:480` | Có |
| SV2-11 | Nhẹ | Nhiệm vụ "Đang làm": bấm Xong rồi bấm lại thì thành "Đang chờ", dù màn hình báo "về đang làm". | `teacher-projects.js:518` | Có |
| SV2-12 | Nhẹ | Chân thẻ dự án ghi "Cập nhật" nhưng hiện ngày tạo. | `teacher-projects.js:268` | Có |
| SV2-13 | Nhẹ | Quên mật khẩu: nút "Dùng email GV demo" điền email không có trong dữ liệu. | `register-reset.js:173`, `forgot-password.html:33` | Có |
| SV2-14 | Nhẹ | Tệp CSV bảng xếp hạng không chặn công thức Excel (tên bắt đầu bằng dấu `=`). | `teacher-leaderboard.js:186` | Có |
| SV2-15 | Nhẹ | Form dự án luôn có 3 giai đoạn cố định, trong khi `prj_05` và `prj_07` có 2 giai đoạn với tên khác. | `teacher-projects.js:89-93` | Chưa |
| SV2-16 | Nhẹ | Bài chưa chấm mở ra đã có sẵn 85 điểm, dễ lưu nhầm. | `teacher-grading.js:98` | Chưa |
| SV2-17 | Nhẹ | Các thẻ lọc ("Tất cả", "Đang mở"…) ở trang Thông báo và 4 trang Giáo viên dùng phông khác phần còn lại, vì `button` không tự nhận phông của trang. | `css/pages/teacher.css:372` | Có |

## 3. Phần SV3: đã sửa

| Mã | Mức | Lỗi | Cách sửa |
|---|---|---|---|
| SV3-01 | Vừa | Không bật JSON Server thì 22/24 trang có một dòng đỏ `ERR_CONNECTION_REFUSED` ở lần mở đầu tiên trong tab. | `api.js` dò server trong Web Worker (`js/api-probe.js`), Console không còn dòng đỏ. Trình duyệt không chạy được Worker thì dò như cũ. |
| SV3-02 | Vừa | Biểu đồ "Dự án theo lĩnh vực" của Admin và trang Khách bỏ qua phân môn Giáo viên đã chọn cho dự án, chỉ đếm theo nhiệm vụ. | Thêm `projectSubjectIds()` trong `subjects.js`, tính cả hai nguồn. |
| SV3-03 | Nhẹ | Điểm trung bình ở Dashboard Admin là 79,4 còn trang Chấm bài là 89, vì Admin tính cả bài bị yêu cầu nộp lại. | Chỉ tính bài đã đạt, ra 89,3. |
| SV3-04 | Nhẹ | README thiếu các tệp mới của SV2 và hướng dẫn về dòng đỏ đã cũ. | Cập nhật README. |
| SV3-05 | Nặng | **Mất dữ liệu khi chạy JSON Server với `--watch`** (lệnh cũ trong README). Hai lần ghi sát nhau làm JSON Server tự khởi động lại: một phần bản ghi không vào `db.json`, web lặng lẽ chuyển sang localStorage trong 60 giây. Gặp khi khôi phục nhiều tài khoản một lúc hoặc khi Giáo viên tạo dự án kèm nhiệm vụ. Thử ghi dồn thì mất 45/96 bản ghi. | `api.js` xếp hàng các lần ghi, cách nhau 60 ms. Mất kết nối thì dò và gửi lại trước khi chuyển sang localStorage. README bỏ `--watch`. Thử lại: mất 0/96. |
| SV3-06 | Vừa | **Firefox trên Windows không nhận ra JSON Server đang bật.** JSON Server chỉ mở địa chỉ `[::1]`, Firefox thử `127.0.0.1` trước nên lần dò đầu mất khoảng 2,1 giây, trong khi web chỉ chờ 0,8 giây rồi dùng localStorage. | `localhost` chậm quá 0,2 giây thì `api-probe.js` dò thẳng cả hai địa chỉ. Lần dò đầu còn tối đa khoảng 0,25 giây. |
| SV3-07 | Vừa | **Điện thoại: thông báo che nút của hộp thoại.** Lưu thất bại thì thông báo nằm đè lên cả nút Hủy và nút Lưu trong 5 giây. | Khi đang mở hộp thoại, thông báo hiện ở mép trên màn hình. |
| SV3-08 | Nhẹ | iPhone: khi thanh công cụ Safari đang hiện, hộp thoại dài cao hơn vùng nhìn thấy, tiêu đề và nút đóng bị cắt 11 đến 29 px (đo bằng mô phỏng). | CSS dùng `dvh`, trình duyệt cũ vẫn dùng `vh`. |
| SV3-09 | Vừa | **Điện thoại: không tạo được người dùng khi bàn phím tự viết hoa chữ đầu.** Gõ `An_nguyen` ở ô Username thì bị báo sai định dạng, trong khi trang Đăng ký và Đăng nhập tự đổi về chữ thường. | Ô Username tắt tự viết hoa và tự đổi về chữ thường. |
| SV3-10 | Nhẹ | **Điện thoại: nút DEMO đè lên hộp thoại**, che một phần ô nhập và nhận nhầm cú chạm. | Nút DEMO nằm dưới hộp thoại và menu. |
| SV3-11 | Nhẹ | iPhone mặc định làm mờ ô bị khóa còn 40%, nên họ tên và email ở trang Hồ sơ, Cài đặt khó đọc. | CSS giữ nguyên độ đậm của chữ. |
| SV3-12 | Nhẹ | iPhone (iOS 26): ô chọn ngày rộng hơn khung 23 px ở trang Cấu hình chương trình và Thiết kế dự án, vì iOS cộng thêm khoảng đệm vào bề rộng của ô. | `style.css` bỏ kiểu riêng của iPhone cho ô chọn ngày. |
| SV3-13 | Vừa | **iPhone: thiếu dữ liệu mà bấm lưu thì không thấy báo lỗi.** Ở form Thêm người dùng, bỏ trống Lớp học rồi bấm Tạo tài khoản: web đặt con trỏ vào ô lỗi, nhưng iPhone không kéo màn hình tới đó khi bàn phím đang mở, nên trông như nút không chạy. | Trên điện thoại, đóng bàn phím rồi cuộn ô lỗi vào giữa màn hình (`js/modules/form-focus.js`), dùng cho cả 8 chỗ kiểm tra dữ liệu ở các form của SV3. |

## 4. Cần cả nhóm quyết định

1. **Điểm của bài phải nộp lại:** `subm_04` bị yêu cầu nộp lại nhưng `scr_03` trong `db.json` vẫn cộng 40 điểm, nên Phạm Thu Hà có 128 điểm thay vì 88. Trang Chấm bài ghi bài loại này được 0 điểm xếp hạng. `db.json` là tệp dùng chung nên chưa ai tự sửa.
2. **Thang điểm thử thách:** mỗi thử thách có điểm tối đa riêng (80 đến 150 trong dữ liệu mẫu), nhưng trang Chấm bài luôn chấm trên 100.
3. **Đăng ký Giáo viên:** ai cũng tự đăng ký được tài khoản Giáo viên và vào chấm bài ngay, không cần duyệt.
4. **Tên đăng nhập:** trang Đăng ký nhận 3–24 ký tự, có cả dấu chấm và gạch ngang. Trang Admin chỉ nhận 4–20 ký tự, không có hai dấu này.
5. **Thông báo bài nộp mới:** Học sinh nộp bài thì Giáo viên chưa nhận được thông báo.

## 5. Kết quả sau khi sửa phần SV3

- Clone mới, mở bằng Live Server: 24/24 trang không có lỗi hay cảnh báo trong Console. Ảnh ở `screenshots/sv3/s3-02/`.
- Kịch bản Học sinh, Giáo viên, Quản trị viên chạy trọn vẹn trên Chrome, Firefox 162 và WebKit 27.2, cả khi lưu bằng localStorage và khi chạy JSON Server 0.17.4 thật, có và không có `--watch`.
- Firefox: mở DevTools, 24/24 trang không có dòng nào trong Console, cả khi JSON Server tắt và bật.
- WebKit, khung iPhone 15 (dọc, ngang) và iPhone SE: 24/24 trang không tràn ngang; kịch bản ba vai trò chạy được chỉ bằng thao tác chạm.
- Khung Pixel 7 (Chrome) và iPhone 15 (WebKit), ngày 23/12: mở 24 trang, gửi phản hồi, tạo người dùng, đăng nhập, mở menu và hộp thoại đều đạt. Trên Chrome còn gặp SV1-18.
- iPhone thật (iOS 26, Chrome, cùng nhân WebKit với Safari), ngày 23/12: 24/24 trang không có lỗi code, không tràn ngang; các lỗi SV3-07, SV3-08, SV3-09 và SV3-11 không còn. Lần chạy này tìm ra SV3-12, SV3-13 và gặp lại SV1-18. Chạy lại trên bản gộp có cả hai bản vá: 24/24 trang đạt, ô chọn ngày vừa khung, đăng xuất rồi bấm Quay lại thì về trang Đăng nhập.
- Mở 24 trang bằng cả 5 vai trò (kể cả chưa đăng nhập), quét 97 đường dẫn nội bộ: không có link hỏng.
- **Giới hạn đã biết:** trên WebKit, mỗi tab có một dòng đỏ khi JSON Server tắt, vì trình duyệt này ghi cả lỗi mạng của Worker. Chức năng không bị ảnh hưởng.
- **Chưa thử:** SV3-13 sau khi sửa đã thử trên iPhone thật, ô báo lỗi cuộn vào giữa màn hình, nhưng lần đó bàn phím đang đóng nên chưa đúng tình huống gây lỗi. Chưa thử bằng ứng dụng Safari và điện thoại Android thật.
