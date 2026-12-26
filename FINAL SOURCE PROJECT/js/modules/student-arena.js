/* =====================================================================
   StemQuest — js/modules/student-arena.js (SV1)
   Sân chơi Thử thách STEM:
   - Chọn thử thách đang mở, hiển thị phân môn S/T/E/M & điểm thưởng
   - Đồng hồ đếm ngược setInterval (JetBrains Mono), tự khóa khi 00:00
   - Stepper 4 bước khoa học (Quan sát → Giả thuyết → Thực hiện → Kết luận)
   - Validation từng bước (>= 10 ký tự, >= 3 từ), gợi ý ẩn/hiện, nộp bài vào submissions
   - Bước Thực hiện có bảng số đo (experiment-log.js), nộp kèm bài cho giáo viên chấm
   - Khung Trắc nghiệm nhanh kèm giải thích liên môn (#quick-quiz-box)
   ===================================================================== */
import { getAll, create } from '../api.js';
import {
  initApp,
  escapeHTML,
  setFieldError,
  renderState,
  showToast,
  confirmDialog
} from '../main.js';
import {
  MEASURE_STEP,
  isSentence,
  newMeasureRows,
  toMeasurements,
  mountMeasureTable,
  measureTableHTML
} from './experiment-log.js';

const session = initApp({
  allowedRoles: ['student'],
  pageTitle: 'Sân chơi Thử thách STEM',
  activeNav: 'student-challenge-arena'
});

/* ---------- Ngân hàng câu hỏi Trắc nghiệm nhanh kèm giải thích ---------- */
const QUICK_QUIZ_BANK = [
  {
    id: 'qz_s1',
    subjectId: 'sub_s',
    code: 'S',
    question: 'Khi 100 g nước lỏng ở 0°C đông đặc hoàn toàn thành nước đá, đại lượng nào sau đây thay đổi?',
    options: [
      'Khối lượng tăng lên còn thể tích giữ nguyên',
      'Khối lượng giữ nguyên còn thể tích tăng lên, làm khối lượng riêng giảm',
      'Cả khối lượng lẫn thể tích đều giảm đi',
      'Khối lượng riêng tăng lên lớn hơn 1 g/cm³'
    ],
    correctIndex: 1,
    explanation: 'Theo định luật bảo toàn khối lượng, m = 100 g không đổi. Khi đóng băng, thể tích nước tăng ~9% nên khối lượng riêng D = m/V giảm xuống ~0,92 g/cm³, nhỏ hơn nước lỏng nên đá nổi.'
  },
  {
    id: 'qz_t1',
    subjectId: 'sub_t',
    code: 'T',
    question: 'Trong mạch chia áp dùng quang trở LDR nối nối tiếp với điện trở 10 kΩ, khi che tối LDR thì điều gì xảy ra?',
    options: [
      'Điện trở LDR tăng vọt, làm điện áp rơi trên LDR tăng lên',
      'Điện trở LDR giảm về 0 Ω, làm tắt đèn LED',
      'Dòng điện trong mạch tăng lên cực đại',
      'Điện áp ở nút chia áp không hề thay đổi'
    ],
    correctIndex: 0,
    explanation: 'LDR có điện trở tỉ lệ nghịch với cường độ sáng. Khi trời tối, R_LDR tăng lên hàng trăm kΩ nên tỉ số phân áp trên nhánh LDR tăng, vượt ngưỡng kích hoạt để bật đèn LED.'
  },
  {
    id: 'qz_e1',
    subjectId: 'sub_e',
    code: 'E',
    question: 'Khi dựng tháp giấy cao từ 10 tờ A4, giải pháp kỹ thuật nào giúp tháp không bị đổ ngang?',
    options: [
      'Làm phần đỉnh tháp thật nặng và chân đế thật hẹp',
      'Để nguyên tờ giấy phẳng dựng đứng không cuộn ống',
      'Cuộn giấy thành các ống trụ/tam giác cứng và mở rộng chân đế để hạ thấp trọng tâm',
      'Dán toàn bộ 10 tờ giấy chồng khít lên nhau thành một tấm phẳng'
    ],
    correctIndex: 2,
    explanation: 'Cuộn tờ giấy thành ống trụ hoặc lăng trụ tam giác giúp tăng mô-men quán tính tiết diện chống uốn dọc; chân đế rộng và hạ trọng tâm giữ đường trọng lực luôn nằm trong đa giác chân đế.'
  },
  {
    id: 'qz_m1',
    subjectId: 'sub_m',
    code: 'M',
    question: 'Bạn cao 1,6 m đứng dưới nắng có bóng dài 2,0 m. Cùng lúc đó bóng cột cờ dài 12,0 m. Chiều cao cột cờ là:',
    options: [
      '8,4 m',
      '9,6 m',
      '10,4 m',
      '15,0 m'
    ],
    correctIndex: 1,
    explanation: 'Hai tam giác vuông tạo bởi tia nắng song song đồng dạng với nhau: h_cờ = 1,6 × (12,0 / 2,0) = 9,6 m.'
  },
  {
    id: 'qz_s2',
    subjectId: 'sub_s',
    code: 'S',
    question: 'Khí sinh ra làm phồng bóng bay khi trộn giấm ăn (CH₃COOH) với baking soda (NaHCO₃) là khí nào?',
    options: [
      'Khí Ôxi (O₂) làm bùng que đóm tàn',
      'Khí Hiđrô (H₂) nhẹ hơn không khí',
      'Khí Các-bô-níc (CO₂) làm tắt que đóm đang cháy',
      'Khí Ni-tơ (N₂)'
    ],
    correctIndex: 2,
    explanation: 'Phản ứng axit – muối hiđrôcacbonat: NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑. Khí CO₂ không duy trì sự cháy.'
  },
  {
    id: 'qz_e2',
    subjectId: 'sub_e',
    code: 'E',
    question: 'Trong thiết kế cầu que kem liên môn Kỹ thuật – Toán, chỉ số hiệu quả kết cấu thường được đánh giá bằng tỉ số nào?',
    options: [
      'Chiều dài cầu chia cho thời gian dán keo',
      'Tải trọng tối đa chịu được chia cho khối lượng bản thân cây cầu',
      'Số lượng que kem nhân với chiều rộng mặt cầu',
      'Khối lượng keo nến chia cho chiều cao giàn'
    ],
    correctIndex: 1,
    explanation: 'Tỉ số Tải trọng cực đại / Khối lượng cầu phản ánh khả năng tối ưu vật liệu của kỹ sư: cầu càng nhẹ nhưng chịu tải càng lớn thì hiệu suất kết cấu càng cao.'
  }
];

const DEFAULT_STAGE_NAMES = ['Quan sát', 'Giả thuyết', 'Thực hiện', 'Kết luận'];

function formatTimer(totalSeconds) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/* ---------- Trạng thái phiên làm bài tại Đấu trường ---------- */
const arenaState = {
  challenges: [],
  subjectsMap: new Map(),
  mySubmissions: [],
  allowChallenges: true,
  defaultTime: 300,

  selectedChallenge: null,
  isRunning: false,
  isFinished: false,
  remainingSec: 300,
  timerId: null,
  currentStepIdx: 0,
  answers: ['', '', '', ''],
  measureRows: [],
  measureTable: null, // bảng đang mở ở bước Thực hiện, bước khác thì null

  quizPool: [...QUICK_QUIZ_BANK],
  quizIndex: 0,
  quizChecked: false
};

/* ---------- Tham chiếu phần tử DOM ---------- */
const els = {
  selector: document.getElementById('challenge-selector'),
  selectorError: document.getElementById('challenge-selector-error'),
  title: document.getElementById('challenge-title'),
  subject: document.getElementById('challenge-subject'),
  points: document.getElementById('challenge-points'),
  statusBadge: document.getElementById('challenge-status'),
  timer: document.getElementById('challenge-timer'),
  startBtn: document.getElementById('start-challenge-btn'),

  stepCounter: document.getElementById('step-counter'),
  stepper: document.getElementById('challenge-stepper'),
  progressWrap: document.querySelector('.st-progress'),
  progressBar: document.getElementById('challenge-progress-bar'),

  form: document.getElementById('challenge-form'),
  fieldset: document.getElementById('challenge-fieldset'),
  stepLegend: document.getElementById('step-legend'),
  stepPrompt: document.getElementById('step-prompt'),
  stepMeasure: document.getElementById('step-measure'),
  stepAnswer: document.getElementById('step-answer'),
  toggleHintBtn: document.getElementById('toggle-hint-btn'),
  stepHint: document.getElementById('step-hint'),
  nextStepBtn: document.getElementById('next-step-btn'),
  submitBtn: document.getElementById('submit-challenge-btn'),
  retryBtn: document.getElementById('retry-challenge-btn'),

  resultBox: document.getElementById('challenge-result'),
  resultScore: document.getElementById('result-score'),
  resultFeedback: document.getElementById('result-feedback'),

  quizQuestion: document.getElementById('quiz-question'),
  quizOptions: document.getElementById('quiz-options'),
  quizExplain: document.getElementById('quiz-explanation'),
  quizCheckBtn: document.getElementById('quiz-check-btn'),
  quizNextBtn: document.getElementById('quiz-next-btn'),

  stateContainer: document.getElementById('arena-state-container')
};

function stopCountdown() {
  if (arenaState.timerId) {
    clearInterval(arenaState.timerId);
    arenaState.timerId = null;
  }
  arenaState.isRunning = false;
}

function updateStatusBadge(text, badgeClass) {
  if (!els.statusBadge) return;
  els.statusBadge.className = badgeClass;
  els.statusBadge.textContent = text;
}

function syncTimerDisplay() {
  if (!els.timer) return;
  els.timer.textContent = formatTimer(arenaState.remainingSec);
  els.timer.classList.remove('is-running', 'is-warning', 'is-expired');

  if (arenaState.isRunning) {
    if (arenaState.remainingSec <= 15) {
      els.timer.classList.add('is-expired');
    } else if (arenaState.remainingSec <= 60) {
      els.timer.classList.add('is-warning');
    } else {
      els.timer.classList.add('is-running');
    }
  } else if (arenaState.remainingSec === 0 && arenaState.isFinished) {
    els.timer.classList.add('is-expired');
  }
}

function hideHint() {
  if (!els.stepHint || !els.toggleHintBtn) return;
  els.stepHint.hidden = true;
  els.toggleHintBtn.setAttribute('aria-expanded', 'false');
  els.toggleHintBtn.textContent = 'Hiện gợi ý';
}

/* Bảng số đo: điền ở bước Thực hiện, xem lại ở bước Kết luận để dựa vào đó mà viết */
function syncStepMeasure() {
  arenaState.measureTable = null;
  if (!els.stepMeasure) return;
  if (arenaState.currentStepIdx === MEASURE_STEP) {
    arenaState.measureTable = mountMeasureTable(els.stepMeasure, arenaState.measureRows);
    return;
  }
  els.stepMeasure.innerHTML = arenaState.currentStepIdx > MEASURE_STEP
    ? `<span class="form-label">Số đo bạn đã ghi</span>${measureTableHTML(toMeasurements(arenaState.measureRows))}`
    : '';
}

function syncStepUI() {
  const challenge = arenaState.selectedChallenge;
  const stages = challenge && Array.isArray(challenge.stages) && challenge.stages.length === 4
    ? challenge.stages
    : DEFAULT_STAGE_NAMES.map((name, idx) => ({
        stepNumber: idx + 1,
        name,
        prompt: 'Chọn thử thách và bấm “Bắt đầu thử thách” để xem yêu cầu của bước này.',
        hint: 'Gợi ý sẽ xuất hiện sau khi bạn bắt đầu thử thách.'
      }));

  const idx = arenaState.currentStepIdx;
  const currentStage = stages[idx] || stages[0];

  if (els.stepCounter) {
    els.stepCounter.textContent = `Bước ${idx + 1} / 4`;
  }

  // Cập nhật 4 ô stepper
  if (els.stepper) {
    els.stepper.querySelectorAll('.st-step').forEach((li, stepIndex) => {
      li.classList.toggle('is-active', stepIndex === idx);
      li.classList.toggle('is-done', stepIndex < idx || (arenaState.isFinished && arenaState.remainingSec > 0));
      if (stepIndex === idx) {
        li.setAttribute('aria-current', 'step');
      } else {
        li.removeAttribute('aria-current');
      }
      const nameSpan = li.querySelector('.st-step-name');
      if (nameSpan && stages[stepIndex]) {
        nameSpan.textContent = stages[stepIndex].name;
      }
    });
  }

  // Thanh tiến trình %
  const progressPct = arenaState.isFinished && arenaState.remainingSec > 0
    ? 100
    : Math.round((idx / 4) * 100);
  if (els.progressBar) {
    els.progressBar.style.width = `${progressPct}%`;
  }
  if (els.progressWrap) {
    els.progressWrap.setAttribute('aria-valuenow', String(progressPct));
  }

  if (els.stepLegend) {
    els.stepLegend.textContent = `Bước ${idx + 1} – ${currentStage.name}`;
  }
  if (els.stepPrompt) {
    els.stepPrompt.textContent = arenaState.isRunning || arenaState.isFinished
      ? currentStage.prompt
      : `${currentStage.prompt} (Bấm “Bắt đầu thử thách” ở trên để mở khóa ô trả lời).`;
  }
  if (els.stepHint) {
    els.stepHint.textContent = currentStage.hint || 'Hãy liên hệ kiến thức liên môn S-T-E-M để lập luận.';
  }
  hideHint();
  syncStepMeasure();

  if (els.stepAnswer) {
    els.stepAnswer.value = arenaState.answers[idx] || '';
    setFieldError(els.stepAnswer, '');
  }

  // Điều khiển hiển thị nút Bước tiếp theo / Nộp bài / Thử lại
  const isLastStep = idx === 3;
  if (els.nextStepBtn) {
    els.nextStepBtn.hidden = isLastStep || arenaState.isFinished;
  }
  if (els.submitBtn) {
    els.submitBtn.hidden = !isLastStep || arenaState.isFinished;
  }
  if (els.retryBtn) {
    els.retryBtn.hidden = !arenaState.isFinished;
    els.retryBtn.disabled = false;
  }
}

function selectChallengeById(challengeId) {
  stopCountdown();
  arenaState.isFinished = false;
  arenaState.currentStepIdx = 0;
  arenaState.answers = ['', '', '', ''];
  arenaState.measureRows = newMeasureRows(challengeId);

  if (els.resultBox) els.resultBox.hidden = true;
  if (els.fieldset) els.fieldset.disabled = true;
  setFieldError(els.selector, '');

  const found = arenaState.challenges.find((c) => c.id === challengeId) || null;
  arenaState.selectedChallenge = found;

  if (!found) {
    if (els.title) els.title.textContent = 'Chưa chọn thử thách';
    if (els.subject) {
      els.subject.textContent = '–';
      els.subject.removeAttribute('data-code');
    }
    if (els.points) els.points.textContent = '0';
    arenaState.remainingSec = arenaState.defaultTime;
    updateStatusBadge('Chưa bắt đầu', 'badge-pending');
    if (els.startBtn) {
      els.startBtn.disabled = !arenaState.allowChallenges;
      els.startBtn.textContent = 'Bắt đầu thử thách';
    }
    syncTimerDisplay();
    syncStepUI();
    filterQuizBySubject(null);
    return;
  }

  const subj = arenaState.subjectsMap.get(found.subjectId);
  if (els.title) els.title.textContent = found.title;
  if (els.subject) {
    const code = subj ? subj.code : 'S';
    const name = subj ? subj.name : found.subjectId;
    els.subject.textContent = `${code} · ${name}`;
    els.subject.setAttribute('data-code', code);
  }
  if (els.points) els.points.textContent = `${found.points} điểm`;

  arenaState.remainingSec = Number(found.timeLimit) || arenaState.defaultTime;

  const alreadySubmitted = arenaState.mySubmissions.some(
    (s) => s.type === 'challenge' && s.targetId === found.id
  );
  if (!arenaState.allowChallenges) {
    updateStatusBadge('Sân chơi tạm đóng', 'badge-disabled');
  } else if (alreadySubmitted) {
    updateStatusBadge('Đã từng nộp · Có thể thử lại', 'badge-completed');
  } else {
    updateStatusBadge('Sẵn sàng', 'badge-pending');
  }

  if (els.startBtn) {
    els.startBtn.disabled = !arenaState.allowChallenges;
    els.startBtn.textContent = 'Bắt đầu thử thách';
  }

  syncTimerDisplay();
  syncStepUI();
  filterQuizBySubject(found.subjectId);
}

function handleTimeout() {
  stopCountdown();
  arenaState.remainingSec = 0;
  arenaState.isFinished = true;
  syncTimerDisplay();

  if (els.fieldset) els.fieldset.disabled = true;
  updateStatusBadge('Hết giờ', 'badge-rejected');

  // Đưa nút Thử lại ra ngoài fieldset bị disabled bằng cách bật nút startBtn thành "Làm lại thử thách"
  if (els.startBtn) {
    els.startBtn.disabled = !arenaState.allowChallenges;
    els.startBtn.textContent = 'Thử lại thử thách';
  }
  if (els.retryBtn) {
    els.retryBtn.hidden = false;
  }

  showToast('Đã hết thời gian làm bài (00:00)! Bấm "Thử lại thử thách" để làm lại từ Bước 1.', 'warning');
}

function startChallenge() {
  if (!arenaState.allowChallenges) {
    showToast('Sân chơi thử thách hiện đang tạm đóng theo cấu hình chương trình.', 'warning');
    return;
  }
  if (!arenaState.selectedChallenge) {
    setFieldError(els.selector, 'Vui lòng chọn một thử thách trước khi bắt đầu.');
    if (els.selector) els.selector.focus();
    return;
  }

  stopCountdown();
  setFieldError(els.selector, '');
  arenaState.isRunning = true;
  arenaState.isFinished = false;
  arenaState.currentStepIdx = 0;
  arenaState.answers = ['', '', '', ''];
  arenaState.measureRows = newMeasureRows(arenaState.selectedChallenge.id);
  arenaState.remainingSec = Number(arenaState.selectedChallenge.timeLimit) || arenaState.defaultTime;

  if (els.resultBox) els.resultBox.hidden = true;
  if (els.fieldset) els.fieldset.disabled = false;
  if (els.startBtn) {
    els.startBtn.disabled = true;
    els.startBtn.textContent = 'Đang tính giờ…';
  }

  updateStatusBadge('Đang làm bài', 'badge-pending');
  syncTimerDisplay();
  syncStepUI();

  if (els.stepAnswer) els.stepAnswer.focus();
  runCountdown();
}

/* Đếm theo giờ thật nên vẫn đúng khi tab bị ẩn hoặc máy ngủ */
function runCountdown() {
  stopCountdown();
  if (arenaState.remainingSec <= 0) {
    handleTimeout();
    return;
  }
  const deadline = Date.now() + arenaState.remainingSec * 1000;
  arenaState.isRunning = true;
  arenaState.timerId = setInterval(() => {
    arenaState.remainingSec = Math.max(0, Math.round((deadline - Date.now()) / 1000));
    if (arenaState.remainingSec <= 0) {
      handleTimeout();
      return;
    }
    syncTimerDisplay();
  }, 1000);
}

function validateCurrentStepAnswer() {
  if (!els.stepAnswer) return false;
  if (arenaState.measureTable && !arenaState.measureTable.validate()) return false;
  const val = els.stepAnswer.value.trim();
  if (!val) {
    setFieldError(els.stepAnswer, 'Vui lòng nhập câu trả lời cho bước hiện tại.');
    els.stepAnswer.focus();
    return false;
  }
  if (val.length < 10) {
    setFieldError(
      els.stepAnswer,
      `Câu trả lời quá ngắn (${val.length}/10 ký tự tối thiểu). Hãy mô tả rõ lập luận của bạn.`
    );
    els.stepAnswer.focus();
    return false;
  }
  if (!isSentence(val)) {
    setFieldError(els.stepAnswer, 'Hãy viết thành câu, ít nhất 3 từ khác nhau.');
    els.stepAnswer.focus();
    return false;
  }
  setFieldError(els.stepAnswer, '');
  arenaState.answers[arenaState.currentStepIdx] = val;
  return true;
}

function goToNextStep() {
  if (!arenaState.isRunning || !validateCurrentStepAnswer()) return;
  arenaState.currentStepIdx += 1;
  syncStepUI();
  if (arenaState.measureTable) arenaState.measureTable.focus();
  else if (els.stepAnswer) els.stepAnswer.focus();
}

/* ---------- Trắc nghiệm nhanh (#quick-quiz-box) ---------- */
function filterQuizBySubject(subjectId) {
  const filtered = subjectId
    ? QUICK_QUIZ_BANK.filter((q) => q.subjectId === subjectId)
    : [];
  arenaState.quizPool = filtered.length ? filtered : [...QUICK_QUIZ_BANK];
  arenaState.quizIndex = 0;
  renderCurrentQuiz();
}

function renderCurrentQuiz() {
  if (!els.quizQuestion || !els.quizOptions) return;
  const item = arenaState.quizPool[arenaState.quizIndex] || QUICK_QUIZ_BANK[0];
  arenaState.quizChecked = false;

  els.quizQuestion.textContent = `[Phân môn ${item.code}] ${item.question}`;
  if (els.quizExplain) {
    els.quizExplain.hidden = true;
    els.quizExplain.textContent = '';
  }

  els.quizOptions.innerHTML = item.options
    .map(
      (opt, idx) => `
      <label class="st-quiz-option" data-opt-index="${idx}">
        <input type="radio" name="quickQuizOption" value="${idx}">
        <span>${escapeHTML(opt)}</span>
      </label>`
    )
    .join('');
}

function checkQuizAnswer() {
  if (!els.quizOptions || !els.quizExplain) return;
  const item = arenaState.quizPool[arenaState.quizIndex] || QUICK_QUIZ_BANK[0];
  const checkedInput = els.quizOptions.querySelector('input[name="quickQuizOption"]:checked');
  if (!checkedInput) {
    showToast('Hãy chọn một đáp án trước khi bấm Kiểm tra đáp án.', 'warning');
    return;
  }

  const chosenIdx = Number(checkedInput.value);
  arenaState.quizChecked = true;

  els.quizOptions.querySelectorAll('.st-quiz-option').forEach((labelEl) => {
    const idx = Number(labelEl.dataset.optIndex);
    labelEl.classList.remove('is-correct', 'is-wrong');
    if (idx === item.correctIndex) {
      labelEl.classList.add('is-correct');
    } else if (idx === chosenIdx && chosenIdx !== item.correctIndex) {
      labelEl.classList.add('is-wrong');
    }
  });

  const isCorrect = chosenIdx === item.correctIndex;
  els.quizExplain.hidden = false;
  els.quizExplain.innerHTML = `
    <strong>${isCorrect ? 'Chính xác!' : 'Chưa chính xác.'}</strong>
    ${escapeHTML(item.explanation)}`;
}

/* ---------- Gắn sự kiện tương tác ---------- */
function bindArenaEvents() {
  if (els.selector) {
    els.selector.addEventListener('change', async () => {
      const nextId = els.selector.value;
      if (arenaState.isRunning && arenaState.selectedChallenge) {
        els.selector.value = arenaState.selectedChallenge.id;
        const ok = await confirmDialog('Bạn đang làm dở một thử thách. Đổi thử thách sẽ xóa các câu trả lời hiện tại.', {
          confirmText: 'Đổi thử thách',
          danger: true
        });
        if (!ok) return;
        els.selector.value = nextId;
      }
      selectChallengeById(nextId);
    });
  }

  // Trình duyệt hỏi lại khi rời trang lúc đang làm bài
  window.addEventListener('beforeunload', (event) => {
    if (arenaState.isRunning) event.preventDefault();
  });

  if (els.startBtn) {
    els.startBtn.addEventListener('click', () => startChallenge());
  }

  if (els.stepAnswer) {
    els.stepAnswer.addEventListener('input', () => {
      setFieldError(els.stepAnswer, '');
      arenaState.answers[arenaState.currentStepIdx] = els.stepAnswer.value;
    });
  }

  if (els.toggleHintBtn) {
    els.toggleHintBtn.addEventListener('click', () => {
      if (!els.stepHint) return;
      const willShow = els.stepHint.hidden;
      els.stepHint.hidden = !willShow;
      els.toggleHintBtn.setAttribute('aria-expanded', String(willShow));
      els.toggleHintBtn.textContent = willShow ? 'Ẩn gợi ý' : 'Hiện gợi ý';
    });
  }

  if (els.nextStepBtn) {
    els.nextStepBtn.addEventListener('click', goToNextStep);
  }

  if (els.retryBtn) {
    els.retryBtn.addEventListener('click', () => startChallenge());
  }

  if (els.form) {
    els.form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!arenaState.isRunning || !arenaState.selectedChallenge) return;
      // Bấm Enter trong ô số đo cũng gửi form: chưa tới bước cuối thì chỉ sang bước tiếp theo
      if (arenaState.currentStepIdx < 3) {
        goToNextStep();
        return;
      }
      if (!validateCurrentStepAnswer()) return;

      stopCountdown();
      const ch = arenaState.selectedChallenge;
      const stages = Array.isArray(ch.stages) && ch.stages.length === 4
        ? ch.stages
        : DEFAULT_STAGE_NAMES.map((name, i) => ({ stepNumber: i + 1, name }));

      const elapsedSec = Math.max(1, (Number(ch.timeLimit) || arenaState.defaultTime) - arenaState.remainingSec);
      const structuredReport = stages
        .map((st, i) => `[Bước ${i + 1} - ${st.name}] ${arenaState.answers[i].trim()}`)
        .join('\n');

      if (els.submitBtn) {
        els.submitBtn.disabled = true;
        els.submitBtn.textContent = 'Đang nộp bài…';
      }

      try {
        const created = await create('submissions', {
          studentId: session.user.id,
          targetId: ch.id,
          type: 'challenge',
          content: structuredReport,
          measurements: toMeasurements(arenaState.measureRows),
          fileUrl: '',
          status: 'pending',
          submittedAt: new Date().toISOString()
        });

        arenaState.mySubmissions.push(created);
        arenaState.isFinished = true;

        if (els.fieldset) els.fieldset.disabled = true;
        if (els.progressBar) els.progressBar.style.width = '100%';
        if (els.progressWrap) els.progressWrap.setAttribute('aria-valuenow', '100');

        updateStatusBadge('Đã nộp · Chờ chấm', 'badge-completed');

        if (els.startBtn) {
          els.startBtn.disabled = false;
          els.startBtn.textContent = 'Giải lại thử thách này';
        }

        if (els.resultBox) {
          els.resultBox.hidden = false;
          if (els.resultScore) {
            els.resultScore.textContent = `Tối đa ${ch.points} điểm (Đang chờ giáo viên chấm)`;
          }
          if (els.resultFeedback) {
            els.resultFeedback.textContent = `Mã bài nộp ${created.id} · Hoàn thành đủ 4 bước khoa học trong ${formatTimer(elapsedSec)}. Kết quả chấm sẽ cập nhật tại trang Lịch sử nộp bài.`;
          }
        }

        showToast('Đã nộp bài thử thách thành công!', 'success');
      } catch (error) {
        showToast(
          error && error.message ? error.message : 'Không thể gửi bài nộp thử thách.',
          'error'
        );
        // Nộp lỗi thì chạy tiếp đồng hồ để học sinh bấm nộp lại được
        if (arenaState.selectedChallenge === ch && !arenaState.isFinished) {
          runCountdown();
          syncTimerDisplay();
        }
      } finally {
        if (els.submitBtn) {
          els.submitBtn.disabled = false;
          els.submitBtn.textContent = 'Nộp bài thử thách';
        }
      }
    });
  }

  if (els.quizCheckBtn) {
    els.quizCheckBtn.addEventListener('click', checkQuizAnswer);
  }
  if (els.quizNextBtn) {
    els.quizNextBtn.addEventListener('click', () => {
      arenaState.quizIndex = (arenaState.quizIndex + 1) % arenaState.quizPool.length;
      renderCurrentQuiz();
    });
  }
}

/* ---------- Nạp dữ liệu thử thách từ API ---------- */
async function loadArenaData() {
  if (!session) return;

  if (els.stateContainer) {
    els.stateContainer.className = '';
    els.stateContainer.hidden = false;
    renderState(els.stateContainer, 'loading', {
      title: 'Đang tải danh sách thử thách…',
      message: 'Đang kết nối ngân hàng thử thách STEM.'
    });
  }

  try {
    const [challenges, subjects, submissions, config] = await Promise.all([
      getAll('challenges'),
      getAll('subjects'),
      getAll('submissions', { studentId: session.user.id }),
      getAll('programConfig')
    ]);

    arenaState.subjectsMap = new Map(subjects.map((s) => [s.id, s]));
    arenaState.mySubmissions = Array.isArray(submissions) ? submissions : [];
    arenaState.allowChallenges = config && typeof config.allowChallenges === 'boolean'
      ? config.allowChallenges
      : true;
    arenaState.defaultTime = config && Number(config.defaultChallengeTime)
      ? Number(config.defaultChallengeTime)
      : 300;

    // Chỉ hiển thị các thử thách đang kích hoạt thuộc phân môn chưa bị vô hiệu hóa
    const activeSubjectIds = new Set(
      subjects.filter((s) => s.status !== 'disabled').map((s) => s.id)
    );
    const activeChallenges = challenges.filter(
      (c) => c.status === 'active' && (activeSubjectIds.size === 0 || activeSubjectIds.has(c.subjectId))
    );
    arenaState.challenges = activeChallenges;

    if (els.selector) {
      els.selector.innerHTML = `<option value="">-- Chọn một thử thách (${activeChallenges.length} đang mở) --</option>` +
        activeChallenges
          .map((c) => {
            const subj = arenaState.subjectsMap.get(c.subjectId);
            const code = subj ? subj.code : 'STEM';
            return `<option value="${escapeHTML(c.id)}">[${escapeHTML(code)}] ${escapeHTML(c.title)} (${c.points}đ · ${formatTimer(c.timeLimit)})</option>`;
          })
          .join('');
    }

    if (!activeChallenges.length) {
      selectChallengeById('');
      if (els.stateContainer) {
        els.stateContainer.hidden = false;
        renderState(els.stateContainer, 'empty', {
          title: 'Hiện chưa có thử thách nào đang mở',
          message: 'Giáo viên chưa mở thử thách mới cho lớp của bạn. Bạn vẫn có thể ôn luyện ở khung Trắc nghiệm nhanh phía trên.'
        });
      }
      return;
    }

    // Tự động chọn sẵn thử thách đầu tiên để học sinh nhìn thấy đầy đủ thông tin ngay khi vào trang
    const firstId = activeChallenges[0].id;
    if (els.selector) els.selector.value = firstId;
    selectChallengeById(firstId);

    if (!arenaState.allowChallenges && els.stateContainer) {
      els.stateContainer.hidden = false;
      renderState(els.stateContainer, 'empty', {
        title: 'Sân chơi thử thách đang tạm đóng',
        message: 'Quản trị viên đang tạm khóa tính năng làm thử thách tính giờ.'
      });
    } else if (els.stateContainer) {
      els.stateContainer.innerHTML = '';
      els.stateContainer.hidden = true;
    }
  } catch (error) {
    if (els.stateContainer) {
      els.stateContainer.hidden = false;
      renderState(els.stateContainer, 'error', {
        title: 'Không thể tải Sân chơi Thử thách',
        message: error && error.message ? error.message : 'Đã xảy ra lỗi khi tải danh sách thử thách.',
        actionText: 'Thử lại',
        onAction: () => loadArenaData()
      });
    }
  }
}

if (session) {
  renderCurrentQuiz();
  bindArenaEvents();
  loadArenaData();
}
