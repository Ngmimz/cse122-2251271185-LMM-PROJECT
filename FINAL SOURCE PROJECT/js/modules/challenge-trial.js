/* =====================================================================
   StemQuest — js/modules/challenge-trial.js (SV3)
   Chế độ chơi thử thử thách cho Khách: 4 bước, có đồng hồ, có gợi ý.
   Câu trả lời chỉ nằm trong bộ nhớ của trang: không gọi api.js,
   không ghi localStorage, không tạo bài nộp và không tính điểm.
   ===================================================================== */
import { escapeHTML, setFieldError, confirmDialog, pageUrl } from '../main.js';
import { MEASURE_STEP, isSentence, newMeasureRows, toMeasurements, mountMeasureTable, measureTableHTML } from './experiment-log.js';

const MIN_ANSWER = 10; // cùng mức tối thiểu với Đấu trường thử thách của Học sinh
const LOW_TIME = 30; // còn chừng này giây thì đồng hồ chuyển màu cảnh báo

/** 125 → '02:05' */
export function clock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * Bắt đầu một lượt chơi thử ngay trong khung xem trước.
 * @param {HTMLElement} panel khung hiển thị
 * @param {{ challenge: object, seconds: number, headHTML: string, loggedIn: boolean, onExit: () => void }} options
 * @returns {{ challengeId: string, canLeave: () => Promise<boolean>, stop: () => void }}
 */
export function startTrial(panel, { challenge, seconds, headHTML, loggedIn, onExit }) {
  const stages = challenge.stages;
  let answers = [];
  let measureRows = [];
  let step = 0;
  let deadline = 0;
  let timer = null;
  let running = false;

  const secondsLeft = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const answerError = (text) => {
    const { length } = text.trim();
    if (length < MIN_ANSWER) return `Câu trả lời cần ít nhất ${MIN_ANSWER} ký tự (hiện có ${length}).`;
    return isSentence(text) ? '' : 'Hãy viết thành câu, ít nhất 3 từ khác nhau.';
  };
  const isAnswered = (index) => !answerError(answers[index] || '');

  function stopClock() {
    clearInterval(timer);
    timer = null;
    running = false;
  }

  /** Tính theo giờ kết thúc, nên vẫn đúng khi trình duyệt làm chậm tab đang ẩn. */
  function tick() {
    const left = secondsLeft();
    const el = panel.querySelector('.vs-trial-clock');
    if (el) {
      el.textContent = clock(left);
      el.classList.toggle('is-low', left <= LOW_TIME);
    }
    const alertEl = panel.querySelector('[data-time-alert]');
    if (alertEl && left <= LOW_TIME && !alertEl.textContent) alertEl.textContent = `Còn ${left} giây.`;
    if (left === 0) finish(true);
  }

  function begin() {
    stopClock();
    answers = stages.map(() => '');
    measureRows = newMeasureRows(challenge.id);
    step = 0;
    deadline = Date.now() + seconds * 1000;
    running = true;
    panel.setAttribute('aria-live', 'off'); // đồng hồ đổi mỗi giây, không để trình đọc màn hình đọc liên tục
    renderStep();
    timer = setInterval(tick, 250);
  }

  function renderStep() {
    const stage = stages[step];
    const isLast = step === stages.length - 1;
    const percent = Math.round((step / stages.length) * 100);
    panel.innerHTML = `
      ${headHTML}
      <div class="vs-trial-bar">
        <span class="text-small">Chơi thử · Bước ${step + 1}/${stages.length}</span>
        <strong class="vs-trial-clock mono" role="timer" aria-live="off" aria-label="Thời gian còn lại">${clock(secondsLeft())}</strong>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="Tiến trình chơi thử"><span style="width:${percent}%"></span></div>
      <span class="sr-only" data-time-alert aria-live="polite"></span>
      <form class="vs-trial-form" novalidate>
        <h3>${escapeHTML(stage.name || `Bước ${step + 1}`)}</h3>
        <p>${escapeHTML(stage.prompt)}</p>
        <div data-measure>${step > MEASURE_STEP ? `<span class="form-label">Số đo bạn đã ghi</span>${measureTableHTML(toMeasurements(measureRows))}` : ''}</div>
        <div class="form-group">
          <label for="trial-answer">Câu trả lời của bạn</label>
          <textarea id="trial-answer" class="form-control" rows="4" maxlength="1000" aria-describedby="trial-answer-error" placeholder="Viết ít nhất ${MIN_ANSWER} ký tự"></textarea>
          <div class="form-error" id="trial-answer-error" aria-live="polite"></div>
        </div>
        ${stage.hint ? `
        <button type="button" class="btn btn-ghost btn-sm" data-hint aria-expanded="false" aria-controls="trial-hint">Hiện gợi ý</button>
        <p class="vs-trial-hint" id="trial-hint" hidden>${escapeHTML(stage.hint)}</p>` : ''}
        <div class="vs-trial-actions">
          ${step ? '<button type="button" class="btn btn-secondary" data-back>Bước trước</button>' : ''}
          <button type="submit" class="btn btn-primary">${isLast ? 'Hoàn thành' : 'Bước tiếp theo'}</button>
        </div>
      </form>
      <button type="button" class="btn btn-ghost btn-sm btn-block" data-exit>Dừng chơi thử</button>`;

    const measureTable = step === MEASURE_STEP ? mountMeasureTable(panel.querySelector('[data-measure]'), measureRows) : null;
    const answer = panel.querySelector('#trial-answer');
    answer.value = answers[step];
    answer.addEventListener('input', () => {
      answers[step] = answer.value;
      if (isAnswered(step)) setFieldError(answer, '');
    });
    panel.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      if (!running) return;
      if (measureTable && !measureTable.validate()) return;
      const problem = answerError(answer.value);
      if (problem) {
        setFieldError(answer, problem);
        answer.focus();
        return;
      }
      if (isLast) finish(false);
      else goTo(step + 1);
    });
    panel.querySelector('[data-back]')?.addEventListener('click', () => goTo(step - 1));
    const hintBtn = panel.querySelector('[data-hint]');
    hintBtn?.addEventListener('click', () => {
      const hint = panel.querySelector('#trial-hint');
      hint.hidden = !hint.hidden;
      hintBtn.textContent = hint.hidden ? 'Hiện gợi ý' : 'Ẩn gợi ý';
      hintBtn.setAttribute('aria-expanded', String(!hint.hidden));
    });
    panel.querySelector('[data-exit]').addEventListener('click', async () => { if (await canLeave()) exit(); });
    tick();
    if (running) (measureTable || answer).focus({ preventScroll: true });
  }

  function goTo(next) {
    step = next;
    renderStep();
  }

  /** timedOut = true khi đồng hồ về 00:00: giữ nguyên những gì đã viết để Khách xem lại. */
  function finish(timedOut) {
    const used = seconds - secondsLeft();
    stopClock();
    const done = stages.filter((_, index) => isAnswered(index)).length;
    panel.innerHTML = `
      ${headHTML}
      <h3 class="vs-trial-title" tabindex="-1">${timedOut ? 'Hết giờ chơi thử' : 'Bạn đã hoàn thành bản chơi thử'}</h3>
      <p>Trả lời ${done}/${stages.length} bước trong ${clock(used)}. Chơi thử không lưu bài và không tính điểm.</p>
      <ol class="step-list vs-trial-review">
        ${stages.map((stage, index) => `
        <li>
          <strong>${escapeHTML(stage.name || `Bước ${index + 1}`)}</strong>
          <span class="vs-trial-answer">${escapeHTML(answers[index].trim() || 'Chưa trả lời')}</span>
          ${index === MEASURE_STEP ? measureTableHTML(toMeasurements(measureRows)) : ''}
          ${stage.hint ? `<span class="text-small">Gợi ý để đối chiếu: ${escapeHTML(stage.hint)}</span>` : ''}
        </li>`).join('')}
      </ol>
      <div class="vs-trial-actions">
        <button type="button" class="btn btn-secondary" data-replay>Chơi lại</button>
        <button type="button" class="btn btn-secondary" data-exit>Xem lại đề</button>
      </div>
      ${loggedIn ? '' : `<a class="btn btn-primary btn-block" href="${pageUrl('login')}">Đăng nhập để làm bài và nhận điểm</a>`}`;
    panel.querySelector('[data-replay]').addEventListener('click', begin);
    panel.querySelector('[data-exit]').addEventListener('click', exit);
    if (document.querySelector('.modal-overlay')) return; // đang mở hộp xác nhận thì không giành con trỏ
    panel.querySelector('.vs-trial-title').focus({ preventScroll: true });
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
  }

  function stop() {
    stopClock();
    panel.setAttribute('aria-live', 'polite');
  }

  function exit() {
    stop();
    onExit();
  }

  /** Hỏi trước khi bỏ câu trả lời đang viết. Hết giờ trong lúc hỏi thì ở lại để Khách xem kết quả. */
  async function canLeave() {
    if (!running || !answers.some((text) => text.trim())) return true;
    const ok = await confirmDialog('Câu trả lời đang viết sẽ mất vì chơi thử không lưu lại. Dừng chơi thử?', {
      title: 'Dừng chơi thử', confirmText: 'Dừng chơi'
    });
    return ok && running;
  }

  begin();
  return { challengeId: challenge.id, canLeave, stop };
}
