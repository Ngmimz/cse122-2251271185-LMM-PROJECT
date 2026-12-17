/* =====================================================================
   StemQuest — js/modules/subjects.js (SV3)
   Tiện ích phân môn dùng chung cho trang Khách, Dashboard và Cấu hình.
   ===================================================================== */

/** Bốn phân môn gốc, đúng thứ tự hiển thị. */
export const STEM = ['S', 'T', 'E', 'M'];

const rank = (code) => (STEM.includes(code) ? STEM.indexOf(code) : STEM.length);

/** Sắp xếp: S, T, E, M đứng trước, phân môn thêm sau xếp theo mã. */
export const compareSubjects = (a, b) => rank(a.code) - rank(b.code) || String(a.code).localeCompare(String(b.code));

/** Biến CSS chứa màu của một phân môn. VD: 'S' → '--stem-s'. */
export const colorVar = (code) => `--stem-${String(code).toLowerCase().replace(/[^a-z]/g, '')}`;

/** Đưa màu do Quản trị viên cấu hình vào biến CSS --stem-*: nhãn, sơ đồ và biểu đồ đổi màu theo. */
export function applySubjectColors(subjects) {
  subjects.forEach((subject) => {
    if (/^#[0-9a-f]{6}$/i.test(subject.color || '')) {
      document.documentElement.style.setProperty(colorVar(subject.code), subject.color);
    }
  });
}

/** Cắt tên quá dài để vừa chỗ hẹp trong SVG. */
export const shortName = (name = '', max = 20) => (name.length > max ? `${name.slice(0, Math.max(1, max - 1))}…` : name);
