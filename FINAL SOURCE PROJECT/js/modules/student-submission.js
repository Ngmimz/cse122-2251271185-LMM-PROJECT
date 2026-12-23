/* =====================================================================
   StemQuest — js/modules/student-submission.js (SV1)
   Nộp sản phẩm & Lịch sử nộp bài:
   - Xóa dòng mẫu tĩnh, tải dữ liệu thực từ projects, challenges, submissions, scores
   - Phân nhóm <optgroup> Dự án liên môn & Thử thách STEM
   - Validation chặt chẽ (targetId, content >= 20 ký tự, fileUrl http/https hợp lệ)
   - Hỗ trợ Tạo bài nộp mới (Create) & Nộp lại / Cập nhật bài cũ (Update)
   ===================================================================== */
import { getAll, getById, create, update } from '../api.js';
import {
  initApp,
  escapeHTML,
  statusBadge,
  formatDate,
  setFieldError,
  renderState,
  showToast
} from '../main.js';

const session = initApp({
  allowedRoles: ['student'],
  pageTitle: 'Nộp sản phẩm & Lịch sử nộp bài',
  activeNav: 'student-submission'
});

const submState = {
  projects: [],
  challenges: [],
  projectsMap: new Map(),
  challengesMap: new Map(),
  mySubmissions: [],
  scoresBySubmId: new Map(),
  editingSubmissionId: null
};

const els = {
  form: document.getElementById('submission-form'),
  targetSelect: document.getElementById('targetId'),
  contentInput: document.getElementById('content'),
  fileUrlInput: document.getElementById('fileUrl'),
  submitBtn: document.getElementById('submission-submit-btn'),
  resetBtn: document.getElementById('submission-reset-btn'),
  submitTitle: document.getElementById('submit-title'),

  historySummary: document.getElementById('history-summary'),
  table: document.getElementById('student-submissions-table'),
  tbody: document.getElementById('student-submissions-body'),
  stateContainer: document.getElementById('submission-state-container')
};

/* ---------- Kiểm tra hợp lệ URL minh chứng ---------- */
function validateHttpUrl(rawValue) {
  const value = String(rawValue || '').trim();
  if (!value) {
    return 'Vui lòng nhập liên kết sản phẩm hoặc video minh chứng.';
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Liên kết minh chứng phải bắt đầu bằng http:// hoặc https://.';
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return 'Tên miền trong liên kết không hợp lệ (ví dụ: https://drive.google.com/...).';
    }
    return '';
  } catch {
    return 'Định dạng URL không hợp lệ (ví dụ: https://drive.google.com/... hoặc https://youtube.com/...).';
  }
}

function clearFormValidation() {
  setFieldError(els.targetSelect, '');
  setFieldError(els.contentInput, '');
  setFieldError(els.fileUrlInput, '');
}

/* ---------- Chế độ Chỉnh sửa / Nộp lại bài cũ ---------- */
function exitEditMode() {
  submState.editingSubmissionId = null;
  if (els.submitTitle) els.submitTitle.textContent = 'Nộp bài mới';
  if (els.submitBtn) els.submitBtn.textContent = 'Nộp bài';
  if (els.targetSelect) els.targetSelect.disabled = false;
  const banner = document.getElementById('st-editing-banner');
  if (banner) banner.remove();
}

function enterEditMode(submission) {
  submState.editingSubmissionId = submission.id;
  clearFormValidation();

  // Đảm bảo option tồn tại trong select kể cả khi mục tiêu đã đóng
  if (els.targetSelect) {
    const exists = [...els.targetSelect.options].some((opt) => opt.value === submission.targetId);
    if (!exists) {
      const opt = document.createElement('option');
      opt.value = submission.targetId;
      opt.dataset.type = submission.type || 'project';
      opt.textContent = `${resolveTargetTitle(submission)} (${submission.targetId})`;
      els.targetSelect.appendChild(opt);
    }
    els.targetSelect.value = submission.targetId;
    els.targetSelect.disabled = true;
  }

  if (els.contentInput) els.contentInput.value = submission.content || '';
  if (els.fileUrlInput) els.fileUrlInput.value = submission.fileUrl || '';
  if (els.submitTitle) {
    els.submitTitle.textContent = `Cập nhật / Nộp lại bài (${submission.id})`;
  }
  if (els.submitBtn) {
    els.submitBtn.textContent = 'Lưu & Nộp lại bài';
  }

  if (els.form) {
    let banner = document.getElementById('st-editing-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'st-editing-banner';
      banner.className = 'st-edit-banner';
      els.form.prepend(banner);
    }
    banner.innerHTML = `
      <span>Đang chỉnh sửa bài nộp <code>${escapeHTML(submission.id)}</code> — <strong>${escapeHTML(resolveTargetTitle(submission))}</strong></span>
      <button type="button" class="btn btn-ghost btn-sm" id="cancel-edit-subm-btn">Hủy chỉnh sửa</button>`;
    const cancelBtn = document.getElementById('cancel-edit-subm-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        if (els.form) els.form.reset();
        clearFormValidation();
        exitEditMode();
      });
    }
    els.form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (els.contentInput) els.contentInput.focus();
  }
}

function resolveTargetTitle(submission) {
  if (submission.type === 'project') {
    const p = submState.projectsMap.get(submission.targetId);
    return p ? `Dự án: ${p.title}` : `Dự án (${submission.targetId})`;
  }
  const c = submState.challengesMap.get(submission.targetId);
  return c ? `Thử thách: ${c.title}` : `Thử thách (${submission.targetId})`;
}

/* ---------- Đổ danh sách Dự án & Thử thách vào <select id="targetId"> ---------- */
function populateTargetOptions() {
  if (!els.targetSelect) return;

  const activeProjects = submState.projects.filter((p) => p.status === 'active');
  const activeChallenges = submState.challenges.filter((c) => c.status === 'active');

  let html = '<option value="">-- Chọn dự án hoặc thử thách --</option>';

  if (activeProjects.length) {
    html += `<optgroup label="Dự án liên môn">` +
      activeProjects
        .map(
          (p) =>
            `<option value="${escapeHTML(p.id)}" data-type="project">Dự án: ${escapeHTML(p.title)}</option>`
        )
        .join('') +
      `</optgroup>`;
  }

  if (activeChallenges.length) {
    html += `<optgroup label="Thử thách STEM">` +
      activeChallenges
        .map(
          (c) =>
            `<option value="${escapeHTML(c.id)}" data-type="challenge">Thử thách: ${escapeHTML(c.title)} (${c.points}đ)</option>`
        )
        .join('') +
      `</optgroup>`;
  }

  els.targetSelect.innerHTML = html;
}

/* ---------- Render bảng Lịch sử bài đã nộp ---------- */
function renderSubmissionsTable() {
  if (!els.tbody) return;

  const sorted = [...submState.mySubmissions].sort((a, b) => {
    const ta = new Date(a.submittedAt || 0).getTime();
    const tb = new Date(b.submittedAt || 0).getTime();
    return tb - ta;
  });

  if (els.historySummary) {
    els.historySummary.textContent = `${sorted.length} bài`;
  }

  if (!sorted.length) {
    els.tbody.innerHTML = '';
    if (els.table) els.table.hidden = true;
    if (els.stateContainer) {
      els.stateContainer.hidden = false;
      renderState(els.stateContainer, 'empty', {
        title: 'Chưa có bài nộp nào',
        message: 'Bạn chưa gửi báo cáo dự án hoặc bài giải thử thách nào. Hãy điền biểu mẫu phía trên để nộp sản phẩm đầu tiên.'
      });
    }
    return;
  }

  if (els.table) els.table.hidden = false;
  if (els.stateContainer) {
    els.stateContainer.innerHTML = '';
    els.stateContainer.hidden = true;
  }

  els.tbody.innerHTML = sorted
    .map((subm) => {
      const scoreRecord = submState.scoresBySubmId.get(subm.id);
      const isGraded = scoreRecord && (subm.status === 'completed' || subm.status === 'rejected');
      const scoreText = isGraded ? `${escapeHTML(scoreRecord.score)}` : '—';
      const feedbackText = scoreRecord && scoreRecord.feedback
        ? escapeHTML(scoreRecord.feedback)
        : subm.status === 'pending'
          ? 'Đang chờ giáo viên chấm điểm'
          : 'Chưa có nhận xét';

      const safeUrl = subm.fileUrl && /^https?:\/\//i.test(subm.fileUrl) ? subm.fileUrl : '';
      const linkHtml = safeUrl
        ? `<div><a class="st-subm-link" href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer">Mở minh chứng ↗</a></div>`
        : '';

      const canResubmit = subm.status === 'rejected' || subm.status === 'pending';
      const actionHtml = canResubmit
        ? `<div class="mt-1"><button type="button" class="btn btn-secondary btn-sm" data-edit-subm="${escapeHTML(subm.id)}">${subm.status === 'rejected' ? 'Nộp lại' : 'Sửa bài'}</button></div>`
        : '';

      return `
        <tr>
          <td data-label="Mã bài"><code>${escapeHTML(subm.id)}</code></td>
          <td data-label="Tên dự án / thử thách">
            <strong>${escapeHTML(resolveTargetTitle(subm))}</strong>
            <div class="text-small text-muted">${escapeHTML(String(subm.content || '').slice(0, 95))}${String(subm.content || '').length > 95 ? '…' : ''}</div>
            ${linkHtml}
          </td>
          <td data-label="Thời gian nộp">${formatDate(subm.submittedAt, true)}</td>
          <td data-label="Trạng thái">${statusBadge(subm.status)}</td>
          <td data-label="Điểm số"><strong class="mono">${scoreText}</strong></td>
          <td data-label="Nhận xét của giáo viên">
            <span>${feedbackText}</span>
            ${actionHtml}
          </td>
        </tr>`;
    })
    .join('');
}

/* ---------- Nạp dữ liệu từ API ---------- */
async function loadSubmissionsData() {
  if (!session) return;

  // Xóa ngay 3 dòng mẫu tĩnh trong HTML trước khi tải dữ liệu thật
  if (els.tbody) els.tbody.innerHTML = '';
  if (els.table) els.table.hidden = true;
  if (els.stateContainer) {
    els.stateContainer.className = '';
    els.stateContainer.hidden = false;
    renderState(els.stateContainer, 'loading', {
      title: 'Đang tải lịch sử nộp bài…',
      message: 'Đang đồng bộ bài nộp và kết quả chấm của giáo viên.'
    });
  }

  try {
    const [projects, challenges, submissions, scores, subjects, config] = await Promise.all([
      getAll('projects'),
      getAll('challenges'),
      getAll('submissions', { studentId: session.user.id }),
      getAll('scores', { studentId: session.user.id }),
      getAll('subjects'),
      getAll('programConfig')
    ]);
    const closedSubjects = new Set(subjects.filter((s) => s.status === 'disabled').map((s) => s.id));

    submState.projects = projects;
    // Admin tắt sân chơi hoặc tắt phân môn thì không cho nộp mới thử thách đó
    submState.challenges = config && config.allowChallenges === false
      ? []
      : challenges.filter((c) => !closedSubjects.has(c.subjectId));
    submState.projectsMap = new Map(projects.map((p) => [p.id, p]));
    submState.challengesMap = new Map(challenges.map((c) => [c.id, c]));
    submState.mySubmissions = Array.isArray(submissions) ? submissions : [];
    submState.scoresBySubmId = new Map(scores.map((sc) => [sc.submissionId, sc]));

    populateTargetOptions();
    renderSubmissionsTable();
  } catch (error) {
    if (els.stateContainer) {
      els.stateContainer.hidden = false;
      renderState(els.stateContainer, 'error', {
        title: 'Không thể tải Lịch sử nộp bài',
        message: error && error.message ? error.message : 'Đã xảy ra lỗi kết nối API.',
        actionText: 'Thử lại',
        onAction: () => loadSubmissionsData()
      });
    }
  }
}

/* ---------- Xử lý sự kiện Form nộp bài & Nộp lại ---------- */
function bindSubmissionEvents() {
  if (els.targetSelect) {
    els.targetSelect.addEventListener('change', () => setFieldError(els.targetSelect, ''));
  }
  if (els.contentInput) {
    els.contentInput.addEventListener('input', () => setFieldError(els.contentInput, ''));
  }
  if (els.fileUrlInput) {
    els.fileUrlInput.addEventListener('input', () => setFieldError(els.fileUrlInput, ''));
  }

  if (els.resetBtn) {
    els.resetBtn.addEventListener('click', () => {
      clearFormValidation();
      exitEditMode();
    });
  }

  if (els.tbody) {
    els.tbody.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-edit-subm]');
      if (!btn) return;
      const submId = btn.dataset.editSubm;
      const found = submState.mySubmissions.find((s) => s.id === submId);
      if (found) enterEditMode(found);
    });
  }

  if (els.form) {
    els.form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const targetId = els.targetSelect ? els.targetSelect.value.trim() : '';
      const selectedOpt = els.targetSelect
        ? els.targetSelect.options[els.targetSelect.selectedIndex]
        : null;
      const targetType = (selectedOpt && selectedOpt.dataset.type) || 'project';
      const content = els.contentInput ? els.contentInput.value.trim() : '';
      const fileUrl = els.fileUrlInput ? els.fileUrlInput.value.trim() : '';

      const targetErr = !targetId ? 'Vui lòng chọn một dự án hoặc thử thách cần nộp.' : '';
      const contentErr = !content
        ? 'Vui lòng nhập nội dung báo cáo thực hành.'
        : content.length < 20
          ? `Nội dung báo cáo cần tối thiểu 20 ký tự (hiện có ${content.length} ký tự).`
          : '';
      // Bài nộp từ Đấu trường vốn không có liên kết: khi sửa được phép để trống
      const editing = submState.mySubmissions.find((s) => s.id === submState.editingSubmissionId);
      const urlErr = !fileUrl && editing && !editing.fileUrl ? '' : validateHttpUrl(fileUrl);

      setFieldError(els.targetSelect, targetErr);
      setFieldError(els.contentInput, contentErr);
      setFieldError(els.fileUrlInput, urlErr);

      if (targetErr || contentErr || urlErr) {
        const firstInvalid = targetErr
          ? els.targetSelect
          : contentErr
            ? els.contentInput
            : els.fileUrlInput;
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const prevBtnLabel = els.submitBtn ? els.submitBtn.textContent : 'Nộp bài';
      if (els.submitBtn) {
        els.submitBtn.disabled = true;
        els.submitBtn.textContent = 'Đang gửi…';
      }

      try {
        const nowIso = new Date().toISOString();
        if (submState.editingSubmissionId) {
          const latest = await getById('submissions', submState.editingSubmissionId);
          if (latest && (latest.status === 'completed' || latest.status === 'archived')) {
            els.form.reset();
            clearFormValidation();
            exitEditMode();
            await loadSubmissionsData();
            showToast('Bài nộp này đã được chấm hoặc lưu trữ nên không sửa được nữa.', 'warning');
            return;
          }
          const updated = await update('submissions', submState.editingSubmissionId, {
            content,
            fileUrl,
            status: 'pending',
            submittedAt: nowIso
          });
          await loadSubmissionsData();
          showToast('Đã gửi bài nộp thành công!', 'success');
          els.form.reset();
          clearFormValidation();
          exitEditMode();
          return;
        }
        await create('submissions', {
          studentId: session.user.id,
          targetId,
          type: targetType,
          content,
          fileUrl,
          status: 'pending',
          submittedAt: nowIso
        });
        els.form.reset();
        clearFormValidation();
        exitEditMode();
        await loadSubmissionsData();
        showToast('Đã gửi bài nộp thành công!', 'success');
      } catch (error) {
        showToast(
          error && error.message ? error.message : 'Không thể lưu bài nộp. Vui lòng thử lại.',
          'error'
        );
      } finally {
        if (els.submitBtn) {
          els.submitBtn.disabled = false;
          els.submitBtn.textContent = submState.editingSubmissionId ? 'Lưu & Nộp lại bài' : prevBtnLabel;
        }
      }
    });
  }
}

if (session) {
  bindSubmissionEvents();
  loadSubmissionsData();
}
