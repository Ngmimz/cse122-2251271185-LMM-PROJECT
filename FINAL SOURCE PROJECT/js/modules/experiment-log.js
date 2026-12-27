/* =====================================================================
   StemQuest — js/modules/experiment-log.js (SV3, cả 3 vai trò cùng dùng)
   Sổ thí nghiệm của bước "Thực hiện":
   - mountMeasureTable(): bảng để Học sinh và Khách điền số đo
   - measureTableHTML():  bảng chỉ đọc cho bước Kết luận và trang Chấm bài
   - isSentence():        chặn câu trả lời gõ bừa như "abcdefghij"
   Bài nộp giữ số đo ở trường tùy chọn measurements: [{ label, value, unit }]
   ===================================================================== */
import { escapeHTML, ICONS } from '../main.js';

export const MEASURE_STEP = 2; // bước "Thực hiện", đếm từ 0
const MIN_ROWS = 2;
const MAX_ROWS = 10;
const MIN_WORDS = 3;

/** Đại lượng cần đo của các thử thách có sẵn. Thử thách khác thì người làm tự đặt tên từng dòng. */
const TEMPLATES = {
  chl_01: [['Khối lượng trước khi đông', 'g'], ['Thể tích trước khi đông', 'cm³'], ['Khối lượng sau khi đông', 'g'], ['Thể tích sau khi đông', 'cm³']],
  chl_02: [['Điện áp khi không che LDR', 'V'], ['Điện áp khi che LDR', 'V']],
  chl_03: [['Chiều cao tháp', 'cm'], ['Cạnh đế', 'cm'], ['Thời gian đứng vững', 'giây']],
  chl_04: [['Chiều cao của bạn', 'm'], ['Bóng của bạn', 'm'], ['Bóng cột cờ', 'm']],
  chl_05: [['Lượng giấm lần 1', 'ml'], ['Chu vi bóng lần 1', 'cm'], ['Lượng giấm lần 2', 'ml'], ['Chu vi bóng lần 2', 'cm']]
};

/** Ít nhất 3 từ khác nhau. Chỉ chặn gõ bừa, không đánh giá đúng sai. */
export function isSentence(text) {
  const words = String(text).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return new Set(words).size >= MIN_WORDS;
}

/** '2,5' và '2.5' đều thành 2.5. Không phải số thì trả về null. */
export function parseNumber(raw) {
  const text = String(raw).trim().replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null;
}

/** Viết số kiểu Việt Nam, không chấm hàng nghìn để ô nhập đọc lại không nhầm 1.500 với 1,5. */
const formatNumber = (value) => value.toLocaleString('vi-VN', { maximumFractionDigits: 6, useGrouping: false });

/** Các dòng trống cho một lượt làm bài mới. fixed: tên và đơn vị có sẵn, chỉ cần điền số. */
export function newMeasureRows(challengeId) {
  const template = TEMPLATES[challengeId];
  if (template) return template.map(([label, unit]) => ({ label, unit, value: '', fixed: true }));
  return Array.from({ length: MIN_ROWS }, () => ({ label: '', unit: '', value: '', fixed: false }));
}

/** Đổi các dòng đang nhập thành dữ liệu để lưu, bỏ dòng thiếu tên hoặc sai số. */
export function toMeasurements(rows) {
  return rows
    .map((row) => ({ label: row.label.trim(), value: parseNumber(row.value), unit: row.unit.trim() }))
    .filter((row) => row.label && row.value !== null);
}

/** Bảng chỉ đọc. Không có số đo nào thì trả về chuỗi rỗng để nơi gọi tự báo. */
export function measureTableHTML(measurements) {
  const rows = (Array.isArray(measurements) ? measurements : []).filter((row) => row && Number.isFinite(row.value));
  if (!rows.length) return '';
  return `
    <table class="measure-table">
      <caption class="sr-only">Bảng số đo</caption>
      <thead class="sr-only"><tr><th scope="col">Đại lượng đo</th><th scope="col">Giá trị</th></tr></thead>
      <tbody>${rows.map((row) => `
        <tr><th scope="row">${escapeHTML(row.label)}</th><td>${formatNumber(row.value)} ${escapeHTML(row.unit)}</td></tr>`).join('')}
      </tbody>
    </table>`;
}

function rowHTML(row, index) {
  const name = escapeHTML(row.label.trim() || `dòng ${index + 1}`);
  const field = (key, label, extra) => `
    <input type="text" class="form-control" data-field="${key}" value="${escapeHTML(row[key])}"
      aria-label="${label}" aria-describedby="measure-error" autocomplete="off" ${extra}>`;
  return `
    <li class="measure-row" data-row="${index}">
      ${row.fixed
        ? `<span>${name}</span>`
        : field('label', `Đại lượng đo, dòng ${index + 1}`, 'maxlength="60" placeholder="Đại lượng đo"')}
      ${field('value', `Giá trị, ${name}`, 'inputmode="decimal" maxlength="12" placeholder="Nhập số"')}
      ${row.fixed
        ? `<span class="measure-unit">${escapeHTML(row.unit)}</span>`
        : field('unit', `Đơn vị, dòng ${index + 1}`, 'maxlength="12" placeholder="Đơn vị"')}
      <button type="button" class="icon-btn" data-remove aria-label="Xóa ${name}">${ICONS.close}</button>
    </li>`;
}

/**
 * Dựng bảng nhập số đo trong box.
 * rows được sửa tại chỗ, nên trang vẽ lại bước này thì số đã nhập vẫn còn.
 * @returns {{ validate: () => boolean, focus: (options?: FocusOptions) => void }}
 */
export function mountMeasureTable(box, rows) {
  box.innerHTML = `
    <div class="measure" role="group" aria-labelledby="measure-title">
      <div class="measure-head">
        <span class="form-label" id="measure-title">Bảng số đo</span>
        <span class="form-hint">Ghi ít nhất ${MIN_ROWS} số đo</span>
      </div>
      <ul class="measure-rows"></ul>
      <div class="form-error" id="measure-error" aria-live="polite"></div>
      <button type="button" class="btn btn-secondary btn-sm" data-add>Thêm dòng</button>
    </div>`;
  const list = box.querySelector('.measure-rows');
  const errorEl = box.querySelector('#measure-error');
  const addBtn = box.querySelector('[data-add]');
  const inputAt = (index, key) => list.querySelector(`[data-row="${index}"] [data-field="${key}"]`);

  const render = () => { list.innerHTML = rows.map(rowHTML).join(''); };
  const showError = (message, input) => {
    list.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    errorEl.textContent = message;
    if (!message) return;
    if (input) input.setAttribute('aria-invalid', 'true');
    (input || addBtn).focus();
  };

  list.addEventListener('input', (event) => {
    const index = Number(event.target.closest('[data-row]').dataset.row);
    rows[index][event.target.dataset.field] = event.target.value;
    if (errorEl.textContent) showError('');
  });
  // Rời ô thì viết lại số cho gọn: gõ 1.500 sẽ thấy ngay thành 1,5 chứ không phải một nghìn rưỡi
  list.addEventListener('change', (event) => {
    const number = event.target.dataset.field === 'value' ? parseNumber(event.target.value) : null;
    if (number === null) return;
    event.target.value = formatNumber(number);
    rows[Number(event.target.closest('[data-row]').dataset.row)].value = event.target.value;
  });
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    rows.splice(Number(button.closest('[data-row]').dataset.row), 1);
    render();
    showError('');
    addBtn.focus();
  });
  addBtn.addEventListener('click', () => {
    if (rows.length >= MAX_ROWS) {
      showError(`Bảng chỉ có tối đa ${MAX_ROWS} dòng.`);
      return;
    }
    rows.push({ label: '', unit: '', value: '', fixed: false });
    render();
    showError('');
    inputAt(rows.length - 1, 'label').focus();
  });

  function validate() {
    for (const [index, row] of rows.entries()) {
      const label = row.label.trim();
      const value = row.value.trim();
      if (!row.fixed && !label && !value && !row.unit.trim()) continue; // dòng để trống thì bỏ qua
      if (!label) {
        showError('Hãy ghi tên đại lượng bạn đo ở dòng này.', inputAt(index, 'label'));
        return false;
      }
      if (parseNumber(value) === null) {
        showError(
          value ? `“${value}” không phải là số. Ví dụ đúng: 2,5` : `Nhập giá trị cho “${label}”, hoặc xóa dòng đó.`,
          inputAt(index, 'value')
        );
        return false;
      }
    }
    if (toMeasurements(rows).length < MIN_ROWS) {
      showError(`Hãy ghi ít nhất ${MIN_ROWS} số đo.`, list.querySelector('[data-field]'));
      return false;
    }
    showError('');
    return true;
  }

  render();
  return { validate, focus: (options) => (list.querySelector('[data-field]') || addBtn).focus(options) };
}
