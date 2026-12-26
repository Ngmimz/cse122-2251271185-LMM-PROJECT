/* =====================================================================
   StemQuest — js/modules/teacher-challenges.js (SV2)
   Biên soạn & Quản lý Thử thách STEM 4 chặng · Xóa mềm (archive) ·
   Tương thích 100% schema student-arena.js (timeLimit tính bằng giây)
   ===================================================================== */
import { getAll, create, update, softDelete } from '../api.js';
import {
  initApp, escapeHTML, statusBadge, renderState, showToast,
  confirmDialog, setFieldError, debounce
} from '../main.js';
import { applySubjectColors } from './subjects.js';

const session = initApp({
  allowedRoles: ['teacher', 'admin'],
  pageTitle: 'Quản lý Thử thách',
  activeNav: 'teacher-challenge-manage'
});

if (session) {
  const els = {
    form: document.getElementById('challenge-form'),
    formHeading: document.getElementById('challenge-form-heading'),
    editBadge: document.getElementById('editing-challenge-badge'),
    idInput: document.getElementById('ch-id'),
    titleInput: document.getElementById('ch-title'),
    subjectInput: document.getElementById('ch-subject'),
    diffInput: document.getElementById('ch-difficulty'),
    timeMinInput: document.getElementById('ch-time-min'),
    pointsInput: document.getElementById('ch-points'),
    descInput: document.getElementById('ch-desc'),
    statusInput: document.getElementById('ch-status'),
    errTitle: document.getElementById('err-ch-title'),
    errDesc: document.getElementById('err-ch-desc'),
    cancelEditBtn: document.getElementById('cancel-ch-edit-btn'),
    resetBtn: document.getElementById('reset-challenge-btn'),
    saveBtn: document.getElementById('save-ch-btn'),
    filterTabs: [...document.querySelectorAll('.tc-filter-tab')],
    searchInput: document.getElementById('ch-search'),
    stateBox: document.getElementById('challenges-state'),
    listBox: document.getElementById('challenges-list')
  };

  const STAGE_NAMES = ['Quan sát', 'Giả thuyết', 'Thực hiện', 'Kết luận'];
  const DIFF_LABELS = { easy: 'Dễ', medium: 'Vừa', hard: 'Khó' };

  const state = {
    challenges: [],
    subjectsById: new Map(),
    statusFilter: 'active',
    keyword: ''
  };

  const stageInputs = [1, 2, 3, 4].map((num) => ({
    stepNumber: num,
    name: STAGE_NAMES[num - 1],
    promptEl: document.getElementById(`ch-stage-${num}-prompt`),
    hintEl: document.getElementById(`ch-stage-${num}-hint`),
    defaultPrompt: document.getElementById(`ch-stage-${num}-prompt`).value,
    defaultHint: document.getElementById(`ch-stage-${num}-hint`).value
  }));

  const resetForm = () => {
    els.idInput.value = '';
    els.titleInput.value = '';
    els.subjectInput.value = 'sub_s';
    els.diffInput.value = 'medium';
    els.timeMinInput.value = '5';
    els.pointsInput.value = '100';
    els.descInput.value = '';
    els.statusInput.value = 'active';
    stageInputs.forEach((s) => {
      s.promptEl.value = s.defaultPrompt;
      s.hintEl.value = s.defaultHint;
    });
    setFieldError(els.titleInput, '');
    setFieldError(els.descInput, '');
    els.errTitle.textContent = '';
    els.errDesc.textContent = '';
    els.formHeading.textContent = 'Biên soạn thử thách mới';
    els.editBadge.classList.add('hidden');
    els.cancelEditBtn.classList.add('hidden');
    els.saveBtn.textContent = 'Lưu thử thách';
  };

  const loadChallengeToForm = (ch) => {
    els.idInput.value = ch.id;
    els.titleInput.value = ch.title || '';
    els.subjectInput.value = ch.subjectId || 'sub_s';
    els.diffInput.value = DIFF_LABELS[ch.difficulty] ? ch.difficulty : 'medium';
    els.timeMinInput.value = String(Math.max(1, Math.round((Number(ch.timeLimit) || 300) / 60)));
    els.pointsInput.value = String(Number(ch.points) || 100);
    els.descInput.value = ch.description || ch.objective || '';
    els.statusInput.value = ch.status === 'archived' ? 'active' : ch.status || 'active';

    const stages = Array.isArray(ch.stages) ? ch.stages : [];
    stageInputs.forEach((s, idx) => {
      const existing = stages[idx] || {};
      s.promptEl.value = existing.prompt || s.defaultPrompt;
      s.hintEl.value = existing.hint || s.defaultHint;
    });

    els.formHeading.textContent = 'Cập nhật thử thách STEM';
    els.editBadge.classList.remove('hidden');
    els.cancelEditBtn.classList.remove('hidden');
    els.saveBtn.textContent = 'Cập nhật thử thách';
    els.form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderChallenges = () => {
    const kw = state.keyword.trim().toLowerCase();
    const list = state.challenges.filter((c) => {
      if (state.statusFilter === 'active' && c.status !== 'active') return false;
      if (state.statusFilter === 'disabled' && c.status !== 'disabled') return false;
      if (state.statusFilter === 'archived' && c.status !== 'archived') return false;
      if (state.statusFilter === 'all' && c.status === 'archived') return false;
      if (!kw) return true;
      const subj = state.subjectsById.get(c.subjectId);
      const hay = `${c.title || ''} ${c.description || ''} ${subj?.name || ''} ${subj?.code || ''}`.toLowerCase();
      return hay.includes(kw);
    });

    if (!list.length) {
      els.listBox.innerHTML = '';
      renderState(els.stateBox, 'empty', {
        title: 'Chưa có thử thách nào phù hợp',
        message: 'Hãy biên soạn đề thử thách 4 chặng mới hoặc đổi bộ lọc.'
      });
      return;
    }

    els.stateBox.innerHTML = '';
    els.listBox.innerHTML = list
      .map((ch) => {
        const subj = state.subjectsById.get(ch.subjectId);
        const mins = Math.max(1, Math.round((Number(ch.timeLimit) || 300) / 60));
        const diffLabel = DIFF_LABELS[ch.difficulty] || 'Vừa';
        const stages = Array.isArray(ch.stages) ? ch.stages : [];
        const isArchived = ch.status === 'archived';

        return `
          <article class="tc-project-card ${isArchived ? 'is-archived' : ''}" data-ch-id="${escapeHTML(ch.id)}">
            <div class="tc-project-head">
              <div>
                <div class="flex mb-1" style="gap:8px;flex-wrap:wrap">
                  <span class="subject-tag" data-code="${escapeHTML(subj?.code || 'S')}">${escapeHTML(subj?.code || 'S')} · ${escapeHTML(subj?.name || 'STEM')}</span>
                  <span class="role-tag">Độ khó: ${escapeHTML(diffLabel)}</span>
                  <span class="role-tag mono">${mins} phút · ${Number(ch.points) || 100}đ</span>
                </div>
                <h3 class="tc-project-title">${escapeHTML(ch.title)}</h3>
              </div>
              ${statusBadge(ch.status)}
            </div>

            <p class="tc-muted-copy mb-0">${escapeHTML(ch.description || ch.objective || '')}</p>

            <div class="tc-stage-grid">
              ${STAGE_NAMES.map((stName, idx) => {
                const st = stages[idx] || {};
                return `
                  <div class="tc-stage-box">
                    <span class="tc-stage-title">${idx + 1}. ${escapeHTML(st.name || stName)}</span>
                    <div class="text-small">${escapeHTML(st.prompt || 'Chưa có câu hỏi chặng')}</div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="tc-card-foot">
              <span class="text-small text-muted mono">ID: ${escapeHTML(ch.id)}</span>
              <div class="btn-group">
                ${
                  isArchived
                    ? `<button type="button" class="btn btn-primary btn-sm" data-act="restore">Khôi phục</button>`
                    : `<button type="button" class="btn btn-secondary btn-sm" data-act="edit">Sửa</button>
                       ${
                         ch.status === 'disabled'
                           ? `<button type="button" class="btn btn-primary btn-sm" data-act="activate">Kích hoạt</button>`
                           : `<button type="button" class="btn btn-secondary btn-sm" data-act="disable">Vô hiệu hóa</button>`
                       }
                       <button type="button" class="btn btn-ghost btn-sm" data-act="archive">Lưu trữ</button>`
                }
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  };

  const loadData = async () => {
    renderState(els.stateBox, 'loading', { title: 'Đang tải ngân hàng thử thách...' });
    try {
      const [challenges, subjects] = await Promise.all([getAll('challenges'), getAll('subjects')]);
      applySubjectColors(subjects);
      state.challenges = challenges;
      state.subjectsById = new Map(subjects.map((s) => [s.id, s]));
      // Danh sách phân môn lấy theo dữ liệu để có cả môn Admin thêm mới
      const currentSubject = els.subjectInput.value;
      els.subjectInput.innerHTML = subjects
        .map((s) => `<option value="${escapeHTML(s.id)}">${escapeHTML(s.code)} · ${escapeHTML(s.name)}</option>`)
        .join('');
      if (state.subjectsById.has(currentSubject)) els.subjectInput.value = currentSubject;
      renderChallenges();
    } catch (err) {
      renderState(els.stateBox, 'error', {
        title: 'Không thể tải thử thách',
        message: err.message || 'Lỗi kết nối API.',
        actionText: 'Thử lại',
        onAction: loadData
      });
    }
  };

  els.resetBtn.addEventListener('click', resetForm);
  els.cancelEditBtn.addEventListener('click', resetForm);

  els.filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.statusFilter = tab.dataset.status || 'active';
      els.filterTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderChallenges();
    });
  });

  els.searchInput.addEventListener(
    'input',
    debounce(() => {
      state.keyword = els.searchInput.value;
      renderChallenges();
    }, 200)
  );

  els.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFieldError(els.titleInput, '');
    setFieldError(els.descInput, '');
    els.errTitle.textContent = '';
    els.errDesc.textContent = '';

    const title = els.titleInput.value.trim();
    const description = els.descInput.value.trim();

    let valid = true;
    if (title.length < 3) {
      setFieldError(els.titleInput, 'Tên thử thách tối thiểu 3 ký tự.');
      els.errTitle.textContent = 'Tên thử thách tối thiểu 3 ký tự.';
      valid = false;
    }
    if (description.length < 10) {
      setFieldError(els.descInput, 'Mô tả bài toán tối thiểu 10 ký tự.');
      els.errDesc.textContent = 'Mô tả bài toán tối thiểu 10 ký tự.';
      valid = false;
    }
    if (!valid) return;

    const editingId = els.idInput.value;
    const isEdit = Boolean(editingId);
    const timeMin = Math.max(1, Math.min(60, Number(els.timeMinInput.value) || 5));
    const points = Math.max(10, Math.min(200, Number(els.pointsInput.value) || 100));

    const payload = {
      title,
      subjectId: els.subjectInput.value || 'sub_s',
      difficulty: els.diffInput.value || 'medium',
      timeLimit: timeMin * 60,
      points,
      description,
      objective: state.challenges.find((c) => c.id === editingId)?.objective || description,
      status: els.statusInput.value || 'active',
      stages: stageInputs.map((s) => ({
        stepNumber: s.stepNumber,
        name: s.name,
        prompt: s.promptEl.value.trim() || s.defaultPrompt,
        hint: s.hintEl.value.trim() || s.defaultHint
      }))
    };

    els.saveBtn.disabled = true;
    els.saveBtn.textContent = 'Đang lưu...';
    try {
      let saved;
      if (isEdit) {
        saved = await update('challenges', editingId, payload);
        const idx = state.challenges.findIndex((c) => c.id === editingId);
        if (idx >= 0) state.challenges[idx] = saved;
      } else {
        saved = await create('challenges', payload);
        state.challenges.unshift(saved);
      }
      resetForm();
      renderChallenges();
      showToast(isEdit ? 'Đã cập nhật thử thách.' : 'Đã thêm thử thách mới lên Đấu trường!', 'success');
    } catch (err) {
      showToast(`Không thể lưu thử thách: ${err.message}`, 'error');
    } finally {
      els.saveBtn.disabled = false;
      els.saveBtn.textContent = els.idInput.value ? 'Cập nhật thử thách' : 'Lưu thử thách';
    }
  });

  els.listBox.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-act]');
    if (!btn) return;
    const card = btn.closest('[data-ch-id]');
    if (!card) return;
    const ch = state.challenges.find((c) => c.id === card.dataset.chId);
    if (!ch) return;

    const act = btn.dataset.act;
    try {
      if (act === 'edit') {
        loadChallengeToForm(ch);
      } else if (act === 'disable') {
        const ok = await confirmDialog(`Vô hiệu hóa thử thách "${ch.title}"? (Tạm ẩn khỏi Đấu trường Học sinh)`, {
          confirmText: 'Vô hiệu hóa'
        });
        if (!ok) return;
        const updated = await softDelete('challenges', ch.id, 'disabled');
        ch.status = updated.status || 'disabled';
        renderChallenges();
        showToast('Đã vô hiệu hóa thử thách.', 'info');
      } else if (act === 'activate') {
        const updated = await update('challenges', ch.id, { status: 'active' });
        ch.status = updated.status || 'active';
        renderChallenges();
        showToast('Đã kích hoạt lại thử thách.', 'success');
      } else if (act === 'archive') {
        const ok = await confirmDialog(`Lưu trữ thử thách "${ch.title}"? (Sẽ ẩn khỏi Đấu trường Học sinh)`, {
          confirmText: 'Lưu trữ'
        });
        if (!ok) return;
        const updated = await softDelete('challenges', ch.id, 'archived');
        ch.status = updated.status || 'archived';
        renderChallenges();
        showToast('Đã lưu trữ thử thách.', 'success');
      } else if (act === 'restore') {
        const updated = await update('challenges', ch.id, { status: 'active' });
        ch.status = updated.status || 'active';
        renderChallenges();
        showToast('Đã mở lại thử thách trên Đấu trường.', 'success');
      }
    } catch (err) {
      showToast(`Lỗi cập nhật trạng thái: ${err.message}`, 'error');
    }
  });

  loadData();
}
