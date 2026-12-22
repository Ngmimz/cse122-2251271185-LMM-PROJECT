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

/**
 * Mã các phân môn của một dự án: phân môn Giáo viên đã chọn cộng với phân môn của từng nhiệm vụ.
 * Dự án mẫu trong db.json chưa có trường subjects nên chỉ tính theo nhiệm vụ.
 */
export function projectSubjectIds(project, tasks) {
  const chosen = Array.isArray(project.subjects) ? project.subjects : [];
  return [...new Set([...chosen, ...tasks.filter((t) => t.projectId === project.id).map((t) => t.subjectId)])];
}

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
