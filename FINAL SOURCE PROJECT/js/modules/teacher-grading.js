/* =====================================================================
   StemQuest — js/modules/teacher-grading.js (SV2)
   Chấm điểm Sản phẩm (submissions → scores) · Rubric 4 tiêu chí ·
   Cập nhật rank · Gửi thông báo tự động tới studentId
   ===================================================================== */
import { getAll, create, update } from '../api.js';
import {
  initApp, escapeHTML, statusBadge, formatDate, renderState, showToast,
  openModal, setFieldError, debounce, pageUrl
} from '../main.js';
import { applySubjectColors } from './subjects.js';
import { measureTableHTML } from './experiment-log.js';
import { aggregateLeaderboard, getStudentRank } from '../leaderboard.js';

const session = initApp({
  allowedRoles: ['teacher', 'admin'],
  pageTitle: 'Chấm điểm Sản phẩm',
  activeNav: 'teacher-grading'
});

if (session) {
  const { user } = session;

  const els = {
    statPending: document.getElementById('grade-stat-pending'),
    statCompleted: document.getElementById('grade-stat-completed'),
    statRejected: document.getElementById('grade-stat-rejected'),
    statAvg: document.getElementById('grade-stat-avg'),
    tabs: [...document.querySelectorAll('.tc-filter-tab')],
    typeSelect: document.getElementById('grading-type'),
    searchInput: document.getElementById('grading-search'),
    stateBox: document.getElementById('grading-state'),
    tbody: document.getElementById('grading-tbody')
  };

  const state = {
    submissions: [],
    scores: [],
    users: [],
    projects: [],
    challenges: [],
    tasks: [],
    subjectsById: new Map(),
    usersById: new Map(),
    projectsById: new Map(),
    challengesById: new Map(),
    scoresBySubId: new Map(),
    statusFilter: 'all',
    typeFilter: '',
    keyword: ''
  };

  const RUBRIC_CRITERIA = [
    { key: 'accuracy', label: 'Độ chính xác khoa học & logic STEM', max: 25 },
    { key: 'creativity', label: 'Tính sáng tạo & tích hợp liên môn', max: 25 },
    { key: 'evidence', label: 'Chất lượng sản phẩm & số liệu đo kiểm', max: 25 },
    { key: 'presentation', label: 'Trình bày báo cáo & hoàn thiện', max: 25 }
  ];

  const isGradedStatus = (status) => status === 'completed' || status === 'graded';

  const getSubmissionMeta = (sub) => {
    const stu = state.usersById.get(sub.studentId);
    const target =
      sub.type === 'challenge'
        ? state.challengesById.get(sub.targetId)
        : state.projectsById.get(sub.targetId);
    const sc = state.scoresBySubId.get(sub.id);
    const effectiveScore = sc ? Number(sc.score) : Number.isFinite(Number(sub.score)) ? Number(sub.score) : null;
    return {
      studentName: stu?.fullName || sub.studentId,
      classId: stu?.classId || 'Chung',
      targetTitle: target?.title || sub.targetId || 'Sản phẩm STEM',
      scoreRecord: sc || null,
      score: effectiveScore,
      feedback: sc?.feedback || sub.feedback || ''
    };
  };

  const splitDefaultRubric = (sub, existingScore) => {
    if (sub.rubric && typeof sub.rubric === 'object') {
      return {
        accuracy: Number(sub.rubric.accuracy) || 0,
        creativity: Number(sub.rubric.creativity) || 0,
        evidence: Number(sub.rubric.evidence) || 0,
        presentation: Number(sub.rubric.presentation) || 0
      };
    }
    if (existingScore !== null && existingScore > 0) {
      const base = Math.floor(existingScore / 4);
      const rem = existingScore - base * 4;
      return {
        accuracy: Math.min(25, base + (rem >= 1 ? 1 : 0)),
        creativity: Math.min(25, base + (rem >= 2 ? 1 : 0)),
        evidence: Math.min(25, base + (rem >= 3 ? 1 : 0)),
        presentation: Math.min(25, base)
      };
    }
    return { accuracy: 0, creativity: 0, evidence: 0, presentation: 0 };
  };

  const openGradingModal = (sub) => {
    const meta = getSubmissionMeta(sub);
    const defaults = splitDefaultRubric(sub, meta.score);
    const safeUrl = sub.fileUrl && /^https?:\/\//i.test(sub.fileUrl) ? sub.fileUrl : '';
    const isRejected = sub.status === 'rejected';

    const bodyHTML = `
      <form id="grading-modal-form" novalidate autocomplete="off">
        <div class="mb-2">
          <div class="flex-between">
            <strong>${escapeHTML(meta.studentName)} (${escapeHTML(meta.classId)})</strong>
            ${statusBadge(sub.status)}
          </div>
          <div class="text-small text-muted mt-1">
            ${sub.type === 'challenge' ? 'Thử thách' : 'Dự án'}: <b>${escapeHTML(meta.targetTitle)}</b> · Nộp lúc ${escapeHTML(formatDate(sub.submittedAt, true))}
          </div>
          <div class="tc-file-preview">
            <div class="text-small"><strong>Nội dung bài làm:</strong></div>
            <p class="tc-muted-copy mb-0 mt-1">${escapeHTML(sub.content || 'Học sinh chỉ đính kèm tệp liên kết.')}</p>
            ${
              sub.type === 'challenge'
                ? `<div class="text-small mt-1"><strong>Số đo của học sinh:</strong></div>
                   ${measureTableHTML(sub.measurements) || '<p class="tc-muted-copy mb-0 mt-1">Bài này không ghi số đo nào.</p>'}`
                : ''
            }
            ${
              safeUrl
                ? `<div class="mt-1"><a href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Mở liên kết sản phẩm</a> <span class="text-small mono text-muted">${escapeHTML(safeUrl)}</span></div>`
                : '<div class="text-small text-muted mt-1">Không có đường dẫn đính kèm.</div>'
            }
          </div>
        </div>

        <div class="mb-2">
          <span class="form-label">Bảng tiêu chí Rubric (Tổng tối đa 100 điểm)</span>
          ${RUBRIC_CRITERIA.map(
            (c) => `
              <div class="tc-rubric-item">
                <label for="rubric-${c.key}">${escapeHTML(c.label)} <span class="text-muted mono">(0–${c.max})</span></label>
                <input type="number" id="rubric-${c.key}" name="${c.key}" class="form-control mono" min="0" max="${c.max}" value="${defaults[c.key]}" required>
              </div>
            `
          ).join('')}
          <div class="tc-rubric-total">
            <strong>Tổng điểm chấm rubric</strong>
            <span class="tc-rubric-score"><span id="rubric-total-val">0</span> / 100</span>
          </div>
          <span class="form-error" id="err-grading-rubric" aria-live="polite"></span>
        </div>

        <div class="form-group">
          <label for="grade-decision">Kết luận đánh giá</label>
          <select id="grade-decision" class="form-control">
            <option value="completed" ${!isRejected ? 'selected' : ''}>Đạt — Ghi nhận điểm vào Bảng xếp hạng</option>
            <option value="rejected" ${isRejected ? 'selected' : ''}>Yêu cầu nộp lại (0 điểm BXH)</option>
          </select>
        </div>

        <div class="form-group">
          <label for="grade-feedback">Nhận xét chi tiết gửi học sinh <span aria-hidden="true">*</span></label>
          <textarea id="grade-feedback" class="form-control" rows="3" placeholder="Nêu ưu điểm, số liệu chính xác hoặc điểm cần cải thiện..." required>${escapeHTML(sub.status === 'pending' ? '' : meta.feedback)}</textarea>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-modal-close>Hủy</button>
          <button type="submit" class="btn btn-primary" id="save-grade-btn">Lưu điểm &amp; gửi thông báo</button>
        </div>
      </form>
    `;

    const modal = openModal({ title: 'Đánh giá & Chấm điểm Rubric', bodyHTML });
    const form = modal.box.querySelector('#grading-modal-form');
    const totalEl = modal.box.querySelector('#rubric-total-val');
    const decisionEl = modal.box.querySelector('#grade-decision');
    const feedbackEl = modal.box.querySelector('#grade-feedback');
    const errRubricEl = modal.box.querySelector('#err-grading-rubric');
    modal.box.querySelector('[data-modal-close]')?.addEventListener('click', () => modal.close());

    const validateRubric = () => {
      if (decisionEl.value === 'rejected') {
        RUBRIC_CRITERIA.forEach((c) => setFieldError(form.querySelector(`#rubric-${c.key}`), ''));
        if (errRubricEl) errRubricEl.textContent = '';
        return { valid: true, total: 0 };
      }

      let valid = true;
      let sum = 0;
      RUBRIC_CRITERIA.forEach((c) => {
        const input = form.querySelector(`#rubric-${c.key}`);
        const raw = input?.value.trim() ?? '';
        const num = Number(raw);
        if (raw === '' || Number.isNaN(num) || num < 0 || num > c.max) {
          setFieldError(input, `Tiêu chí ${c.label} phải từ 0 đến ${c.max}.`);
          valid = false;
        } else {
          setFieldError(input, '');
          sum += Math.round(num);
        }
      });

      if (errRubricEl) {
        errRubricEl.textContent = valid
          ? ''
          : 'Mỗi tiêu chí phải nằm trong khoảng 0 đến 25 điểm (tổng tối đa 100).';
      }
      return { valid, total: sum };
    };

    const recalcTotal = () => {
      if (decisionEl.value === 'rejected') {
        totalEl.textContent = '0';
        validateRubric();
        return 0;
      }
      const res = validateRubric();
      totalEl.textContent = res.valid ? String(res.total) : '—';
      return res.total;
    };

    form.addEventListener('input', recalcTotal);
    decisionEl.addEventListener('change', recalcTotal);
    recalcTotal();

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const decision = decisionEl.value === 'rejected' ? 'rejected' : 'completed';
      const check = validateRubric();
      if (!check.valid) {
        showToast('Điểm từng tiêu chí phải hợp lệ (0–25 điểm).', 'warning');
        return;
      }
      const feedback = feedbackEl.value.trim();
      if (feedback.length < 5) {
        showToast('Vui lòng nhập nhận xét tối thiểu 5 ký tự cho học sinh.', 'warning');
        feedbackEl.focus();
        return;
      }

      const rubric = {};
      RUBRIC_CRITERIA.forEach((c) => {
        const input = form.querySelector(`#rubric-${c.key}`);
        rubric[c.key] = Math.round(Math.max(0, Math.min(c.max, Number(input?.value) || 0)));
      });
      const finalScore = decision === 'rejected' ? 0 : check.total;
      const now = new Date().toISOString();

      const btn = modal.box.querySelector('#save-grade-btn');
      btn.disabled = true;
      btn.textContent = 'Đang đồng bộ điểm...';

      try {
        const updatedSub = await update('submissions', sub.id, {
          status: decision,
          score: finalScore,
          maxScore: 100,
          rubric,
          feedback,
          gradedBy: user.id,
          gradedAt: now
        });

        const sIdx = state.submissions.findIndex((item) => item.id === sub.id);
        if (sIdx >= 0) state.submissions[sIdx] = updatedSub;

        // Upsert scores theo submissionId (tương thích student-submission.js & student-dashboard.js)
        const existingScoreRow = state.scores.find((sc) => sc.submissionId === sub.id);
        let savedScoreRow;
        if (existingScoreRow) {
          savedScoreRow = await update('scores', existingScoreRow.id, {
            studentId: sub.studentId,
            submissionId: sub.id,
            score: finalScore,
            feedback,
            gradedBy: user.id,
            updatedAt: now
          });
          const scIdx = state.scores.findIndex((sc) => sc.id === savedScoreRow.id);
          if (scIdx >= 0) state.scores[scIdx] = savedScoreRow;
        } else {
          savedScoreRow = await create('scores', {
            studentId: sub.studentId,
            submissionId: sub.id,
            score: finalScore,
            rank: 0,
            feedback,
            gradedBy: user.id,
            updatedAt: now
          });
          state.scores.push(savedScoreRow);
        }

        // Tính lại rank mới và cập nhật trường rank trên các bản ghi scores của học sinh đó
        const ranked = aggregateLeaderboard({
          users: state.users,
          scores: state.scores,
          submissions: state.submissions,
          projects: state.projects,
          challenges: state.challenges,
          tasks: state.tasks
        });
        const newRank = getStudentRank(ranked, sub.studentId) || 0;
        const studentScoreRows = state.scores.filter((sc) => sc.studentId === sub.studentId);
        await Promise.all(
          studentScoreRows.map((sc) => update('scores', sc.id, { rank: newRank }))
        );
        studentScoreRows.forEach((sc) => {
          sc.rank = newRank;
        });

        state.scoresBySubId = new Map(state.scores.map((sc) => [sc.submissionId, sc]));

        // Gửi thông báo tự động tới studentId
        await create('notifications', {
          userId: sub.studentId,
          title:
            decision === 'rejected'
              ? `Bài "${meta.targetTitle}" cần chỉnh sửa & nộp lại`
              : `Đã có điểm ${finalScore}/100 cho "${meta.targetTitle}"`,
          message: `${user.fullName}: ${feedback}`,
          category: 'grade',
          status: 'unread',
          isRead: false,
          actionUrl: pageUrl('student-submission'),
          actionLabel: 'Xem điểm & nhận xét',
          createdAt: now
        });

        modal.close();
        renderTable();
        showToast(
          `Đã chấm ${finalScore}/100 điểm cho ${meta.studentName}${newRank ? ` (Hạng hiện tại: #${newRank})` : ''}.`,
          'success'
        );
      } catch (err) {
        showToast(`Lỗi lưu điểm: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Lưu điểm & gửi thông báo';
      }
    });
  };

  const renderTable = () => {
    const pendingCnt = state.submissions.filter((s) => s.status === 'pending').length;
    const completedSubs = state.submissions.filter((s) => isGradedStatus(s.status));
    const rejectedCnt = state.submissions.filter((s) => s.status === 'rejected').length;

    const gradedValues = completedSubs
      .map((s) => getSubmissionMeta(s).score)
      .filter((v) => v !== null && !Number.isNaN(v));
    const avgScore = gradedValues.length
      ? Math.round(gradedValues.reduce((a, b) => a + b, 0) / gradedValues.length)
      : 0;

    els.statPending.textContent = String(pendingCnt);
    els.statCompleted.textContent = String(completedSubs.length);
    els.statRejected.textContent = String(rejectedCnt);
    els.statAvg.textContent = String(avgScore);

    const kw = state.keyword.trim().toLowerCase();
    const list = state.submissions
      .filter((sub) => {
        if (state.statusFilter === 'pending' && sub.status !== 'pending') return false;
        if (state.statusFilter === 'completed' && !isGradedStatus(sub.status)) return false;
        if (state.statusFilter === 'rejected' && sub.status !== 'rejected') return false;
        if (state.typeFilter && sub.type !== state.typeFilter) return false;
        if (!kw) return true;
        const meta = getSubmissionMeta(sub);
        return `${meta.studentName} ${meta.classId} ${meta.targetTitle}`.toLowerCase().includes(kw);
      })
      .sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime();
      });

    if (!list.length) {
      els.tbody.innerHTML = '';
      renderState(els.stateBox, 'empty', {
        title: 'Không có bài nộp nào khớp bộ lọc',
        message: 'Hãy đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm.'
      });
      return;
    }

    els.stateBox.innerHTML = '';
    els.tbody.innerHTML = list
      .map((sub) => {
        const meta = getSubmissionMeta(sub);
        const typeLabel = sub.type === 'challenge' ? 'Thử thách' : 'Dự án';
        const scoreText =
          sub.status === 'pending' || meta.score === null ? '—' : `${meta.score}/100`;
        return `
          <tr>
            <td data-label="Học sinh & Lớp">
              <strong>${escapeHTML(meta.studentName)}</strong>
              <div class="text-small text-muted">${escapeHTML(meta.classId)}</div>
            </td>
            <td data-label="Dự án / Thử thách">
              <div>${escapeHTML(meta.targetTitle)}</div>
              ${meta.feedback ? `<div class="text-small text-muted">${escapeHTML(meta.feedback)}</div>` : ''}
            </td>
            <td data-label="Loại"><span class="role-tag">${typeLabel}</span></td>
            <td data-label="Ngày nộp" class="mono">${escapeHTML(formatDate(sub.submittedAt, true))}</td>
            <td data-label="Trạng thái">${statusBadge(sub.status)}</td>
            <td data-label="Điểm" class="mono"><strong>${scoreText}</strong></td>
            <td data-label="Thao tác" class="cell-actions">
              <button type="button" class="btn ${sub.status === 'pending' ? 'btn-primary' : 'btn-secondary'} btn-sm" data-grade-id="${escapeHTML(sub.id)}">
                ${sub.status === 'pending' ? 'Chấm điểm' : 'Sửa điểm'}
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  };

  const loadData = async () => {
    renderState(els.stateBox, 'loading', { title: 'Đang tải danh sách bài nộp...' });
    try {
      const [submissions, scores, users, projects, challenges, tasks, subjects] = await Promise.all([
        getAll('submissions'),
        getAll('scores'),
        getAll('users'),
        getAll('projects'),
        getAll('challenges'),
        getAll('tasks'),
        getAll('subjects')
      ]);

      applySubjectColors(subjects);
      state.submissions = submissions;
      state.scores = scores;
      state.users = users;
      state.projects = projects;
      state.challenges = challenges;
      state.tasks = tasks;
      state.subjectsById = new Map(subjects.map((s) => [s.id, s]));
      state.usersById = new Map(users.map((u) => [u.id, u]));
      state.projectsById = new Map(projects.map((p) => [p.id, p]));
      state.challengesById = new Map(challenges.map((c) => [c.id, c]));
      state.scoresBySubId = new Map(scores.map((sc) => [sc.submissionId, sc]));

      renderTable();

      const preselectId = new URLSearchParams(window.location.search).get('sub');
      if (preselectId) {
        const sub = state.submissions.find((s) => s.id === preselectId);
        if (sub) openGradingModal(sub);
      }
    } catch (err) {
      renderState(els.stateBox, 'error', {
        title: 'Không thể tải danh sách bài nộp',
        message: err.message || 'Lỗi kết nối API.',
        actionText: 'Thử lại',
        onAction: loadData
      });
    }
  };

  els.tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.statusFilter = tab.dataset.status || 'all';
      els.tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderTable();
    });
  });

  els.typeSelect.addEventListener('change', () => {
    state.typeFilter = els.typeSelect.value;
    renderTable();
  });

  els.searchInput.addEventListener(
    'input',
    debounce(() => {
      state.keyword = els.searchInput.value;
      renderTable();
    }, 200)
  );

  els.tbody.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-grade-id]');
    if (!btn) return;
    const sub = state.submissions.find((s) => s.id === btn.dataset.gradeId);
    if (sub) openGradingModal(sub);
  });

  loadData();
}
