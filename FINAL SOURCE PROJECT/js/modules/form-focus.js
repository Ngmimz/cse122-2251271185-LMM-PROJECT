/* =====================================================================
   StemQuest — js/modules/form-focus.js (SV3)
   Đưa người dùng tới ô đang báo lỗi sau khi bấm lưu.
   Dùng chung cho form của các trang Admin, Hồ sơ, Cài đặt và Phản hồi.
   ===================================================================== */

/**
 * Máy tính: đặt con trỏ vào ô lỗi.
 * Điện thoại: khi bàn phím đang mở, iPhone không kéo màn hình tới ô được chọn bằng code,
 * nên đóng bàn phím rồi cuộn ô lỗi vào giữa màn hình.
 * @param {HTMLElement|null} field
 */
export function showInvalid(field) {
  if (!field) return;
  if (!window.matchMedia('(pointer: coarse)').matches) {
    field.focus();
    return;
  }
  if (document.activeElement) document.activeElement.blur();
  field.scrollIntoView({ block: 'center' });
}
