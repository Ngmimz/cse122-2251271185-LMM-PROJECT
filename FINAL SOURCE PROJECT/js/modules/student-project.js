/* =====================================================================
   StemQuest — js/modules/student-project.js (SV1)
   Dự án Liên môn & Sơ đồ SVG Tương tác:
   - Chọn dự án đang mở, hiển thị mô tả & danh sách các giai đoạn (phases)
   - Sơ đồ SVG liên môn (#stem-interdisciplinary-svg): click / Enter / Space
     lên 4 nút S – T – E – M để highlight nhánh & lọc bảng nhiệm vụ
   - Tick checkbox cập nhật tiến độ tasks qua api.update() ngay tức thì
   ===================================================================== */
import { getAll, update } from '../api.js';
import {
  initApp,
  escapeHTML,
  statusBadge,
  formatDate,
  renderState,
  showToast
} from '../main.js';

const session = initApp({
  allowedRoles: ['student'],
  pageTitle: 'Dự án Liên môn',
  activeNav: 'student-project'
});

const CORE_SUBJECT_IDS = new Set(['sub_s', 'sub_t', 'sub_e', 'sub_m']);

const projectState = {
  projects: [],
  tasks: [],
  subjects: [],
  subjectsMap: new Map(),
  usersMap: new Map(),
  selectedProjectId: '',
  activeSubjectFilter: null // null | 'sub_s' | 'sub_t' | 'sub_e' | 'sub_m' | extra subjectId
};

const els = {
  selector: document.getElementById('project-selector'),
  description: document.getElementById('project-description'),
  phasesList: document.getElementById('project-phases'),
  svg: document.getElementById('stem-interdisciplinary-svg'),
  svgProjectTitle: document.getElementById('svg-project-title'),
  svgResetBtn: document.getElementById('svg-reset-btn'),
  svgFilterNote: document.getElementById('svg-filter-note'),
  tasksSummary: document.getElementById('tasks-summary'),
  tasksTable: document.getElementById('project-tasks-list'),
  tasksBody: document.getElementById('project-tasks-body'),
  stateContainer: document.getElementById('project-state-container')
};

function truncateSvgTitle(title, maxLen = 20) {
  const clean = String(title || 'Dự án STEM').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

function sanitizeCssColor(color) {
  const raw = String(color || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(raw) || /^(rgb|hsl)a?\([\d\s.,%+-]+\)$/.test(raw)) {
    return raw;
  }
  return '';
}

function toggleSubjectFilter(subjectId) {
  if (!subjectId) return;
  projectState.activeSubjectFilter =
    projectState.activeSubjectFilter === subjectId ? null : subjectId;
  syncSvgVisualState();
  renderTasksTable();
}

/* ---------- Thanh nút lọc cho các phân môn mở rộng ngoài S-T-E-M ---------- */
function renderExtraSubjectFilters() {
  if (!els.svg || !els.svg.parentElement) return;

  const projectTasks = projectState.tasks.filter(
    (t) => t.projectId === projectState.selectedProjectId
  );
  const taskSubjectIds = new Set(projectTasks.map((t) => t.subjectId).filter(Boolean));
  const extraSubjects = projectState.subjects.filter(
    (s) => !CORE_SUBJECT_IDS.has(s.id) && (s.status !== 'disabled' || taskSubjectIds.has(s.id))
  );

  let container = document.getElementById('extra-subject-filters');
  if (!extraSubjects.length) {
    if (container) {
      container.hidden = true;
      container.innerHTML = '';
    }
    return;
  }

  if (!container) {
    container = document.createElement('div');
    container.id = 'extra-subject-filters';
    container.className = 'st-extra-subjects';
    container.setAttribute('role', 'group');
    container.setAttribute('aria-label', 'Lọc nhiệm vụ theo phân môn mở rộng');
    els.svg.insertAdjacentElement('afterend', container);
    container.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-subject]');
      if (!btn) return;
      toggleSubjectFilter(btn.dataset.subject);
    });
  }

  container.hidden = false;
  container.innerHTML = extraSubjects
    .map((s) => {
      const dotColor = sanitizeCssColor(s.color) || 'var(--primary)';
      const code = escapeHTML(s.code || s.id);
      const name = escapeHTML(s.name || s.code || s.id);
      return `
        <button
          type="button"
          class="st-extra-subject-pill"
          data-subject="${escapeHTML(s.id)}"
          aria-pressed="false">
          <span class="st-extra-subject-dot" style="background:${dotColor}" aria-hidden="true"></span>
          <span>${code} – ${name}</span>
        </button>`;
    })
    .join('');
}

/* ---------- Đồng bộ trạng thái trực quan trên sơ đồ SVG ---------- */
function syncSvgVisualState() {
  if (!els.svg) return;
  const activeSub = projectState.activeSubjectFilter;

  els.svg.querySelectorAll('.st-svg-node').forEach((node) => {
    const subId = node.dataset.subject;
    const isSelected = activeSub === subId;
    const isDimmed = Boolean(activeSub && !isSelected);
    node.classList.toggle('is-active', isSelected);
    node.classList.toggle('is-dim', isDimmed);
    node.setAttribute('aria-pressed', String(isSelected));
  });

  els.svg.querySelectorAll('.st-svg-links line').forEach((line) => {
    const subId = line.dataset.subject;
    const isSelected = activeSub === subId;
    const isDimmed = Boolean(activeSub && !isSelected);
    line.classList.toggle('is-active', isSelected);
    line.classList.toggle('is-dim', isDimmed);
  });

  const extraBox = document.getElementById('extra-subject-filters');
  if (extraBox) {
    extraBox.querySelectorAll('button[data-subject]').forEach((btn) => {
      const subId = btn.dataset.subject;
      const isSelected = activeSub === subId;
      const isDimmed = Boolean(activeSub && !isSelected);
      btn.classList.toggle('is-active', isSelected);
      btn.classList.toggle('is-dim', isDimmed);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  if (els.svgFilterNote) {
    if (!activeSub) {
      els.svgFilterNote.textContent = 'Đang hiển thị nhiệm vụ của tất cả các phân môn.';
    } else {
      const subj = projectState.subjectsMap.get(activeSub);
      const label = subj ? `${subj.code} – ${subj.name}` : activeSub;
      els.svgFilterNote.textContent = `Đang lọc nhiệm vụ theo phân môn ${label} (nhấn lại nút hoặc bấm “Bỏ lọc môn” để hiện tất cả).`;
    }
  }
}

/* ---------- Render thông tin dự án & các giai đoạn (phases) ---------- */
function renderProjectHeader(project) {
  if (!project) {
    if (els.description) els.description.textContent = 'Mô tả dự án sẽ hiển thị sau khi bạn chọn.';
    if (els.svgProjectTitle) els.svgProjectTitle.textContent = 'Chưa chọn dự án';
    if (els.phasesList) {
      els.phasesList.innerHTML = '<li class="text-muted">Chưa có giai đoạn nào để hiển thị.</li>';
    }
    return;
  }

  if (els.description) {
    els.description.textContent = project.description || 'Dự án STEM tích hợp liên môn.';
  }
  if (els.svgProjectTitle) {
    els.svgProjectTitle.textContent = truncateSvgTitle(project.title, 20);
  }

  const phases = Array.isArray(project.phases) ? project.phases : [];
  if (els.phasesList) {
    if (!phases.length) {
      els.phasesList.innerHTML = '<li class="text-muted">Dự án này chưa chia giai đoạn chi tiết.</li>';
    } else {
      els.phasesList.innerHTML = phases
        .map(
          (ph) => `
          <li class="st-phase-item">
            <strong>Giai đoạn ${escapeHTML(ph.phaseNumber)}: ${escapeHTML(ph.name)}</strong>
            <span>${escapeHTML(ph.goal || '')}</span>
          </li>`
        )
        .join('');
    }
  }
}

/* ---------- Render bảng nhiệm vụ theo dự án & bộ lọc môn ---------- */
function renderTasksTable() {
  if (!els.tasksBody) return;

  const projectTasks = projectState.tasks.filter(
    (t) => t.projectId === projectState.selectedProjectId
  );
  const completedAll = projectTasks.filter((t) => t.status === 'completed').length;

  if (els.tasksSummary) {
    els.tasksSummary.textContent = `${completedAll} / ${projectTasks.length} hoàn thành`;
  }

  const visibleTasks = projectState.activeSubjectFilter
    ? projectTasks.filter((t) => t.subjectId === projectState.activeSubjectFilter)
    : projectTasks;

  if (!visibleTasks.length) {
    els.tasksBody.innerHTML = '';
    if (els.tasksTable) els.tasksTable.hidden = true;
    if (els.stateContainer) {
      els.stateContainer.hidden = false;
      const subj = projectState.activeSubjectFilter
        ? projectState.subjectsMap.get(projectState.activeSubjectFilter)
        : null;
      renderState(els.stateContainer, 'empty', {
        title: subj
          ? `Chưa có nhiệm vụ cho môn ${subj.code} – ${subj.name}`
          : 'Dự án chưa có nhiệm vụ nào',
        message: subj
          ? 'Hãy bấm “Bỏ lọc môn” hoặc chọn một nút phân môn khác trên sơ đồ SVG.'
          : 'Giáo viên hướng dẫn chưa phân bổ nhiệm vụ con cho dự án này.',
        actionText: subj ? 'Bỏ lọc môn' : '',
        onAction: subj
          ? () => {
              projectState.activeSubjectFilter = null;
              syncSvgVisualState();
              renderTasksTable();
            }
          : undefined
      });
    }
    return;
  }

  if (els.tasksTable) els.tasksTable.hidden = false;
  if (els.stateContainer) {
    els.stateContainer.innerHTML = '';
    els.stateContainer.hidden = true;
  }

  const currentUserId = session.user.id;
  const selectedProject = projectState.projects.find((p) => p.id === projectState.selectedProjectId);
  const isOpen = Boolean(selectedProject) && selectedProject.status === 'active';

  els.tasksBody.innerHTML = visibleTasks
    .map((task) => {
      const subj = projectState.subjectsMap.get(task.subjectId);
      const code = subj ? subj.code : 'S';
      const subjName = subj ? subj.name : task.subjectId;
      const isDone = task.status === 'completed';
      const isMine = task.assignedTo === currentUserId;
      const assignee = projectState.usersMap.get(task.assignedTo);
      const ownerBadge = isMine
        ? '<span class="st-task-owner">Của bạn</span>'
        : assignee
          ? `<span class="st-task-owner is-peer">${escapeHTML(assignee.fullName)}</span>`
          : '';

      return `
        <tr data-task-id="${escapeHTML(task.id)}">
          <td data-label="Hoàn thành">
            <input
              type="checkbox"
              class="st-task-check"
              data-task-toggle="${escapeHTML(task.id)}"
              ${isDone ? 'checked' : ''}
              ${(isMine || !task.assignedTo) && isOpen ? '' : 'disabled'}
              aria-label="Đánh dấu hoàn thành nhiệm vụ ${escapeHTML(task.title)}">
          </td>
          <td data-label="Nhiệm vụ">
            <span class="st-task-title ${isDone ? 'is-done' : ''}">${escapeHTML(task.title)}</span>
            ${ownerBadge}
          </td>
          <td data-label="Phân môn">
            <span class="subject-tag" data-code="${escapeHTML(code)}">${escapeHTML(code)} · ${escapeHTML(subjName)}</span>
          </td>
          <td data-label="Giai đoạn">Giai đoạn ${escapeHTML(task.phase)}</td>
          <td data-label="Hạn nộp">${formatDate(task.dueDate)}</td>
          <td data-label="Trạng thái">${statusBadge(task.status)}</td>
        </tr>`;
    })
    .join('');
}

/* ---------- Xử lý tick đổi trạng thái nhiệm vụ (CRUD Update) ---------- */
async function handleTaskToggle(taskId, checked, checkboxEl) {
  const idx = projectState.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return;

  const task = projectState.tasks[idx];
  const selectedProject = projectState.projects.find((p) => p.id === projectState.selectedProjectId);
  const isOpen = Boolean(selectedProject) && selectedProject.status === 'active';
  const canToggle = (!task.assignedTo || task.assignedTo === session.user.id) && isOpen;
  if (!canToggle) {
    checkboxEl.checked = task.status === 'completed';
    checkboxEl.disabled = true;
    showToast('Bạn không có quyền cập nhật trạng thái nhiệm vụ này.', 'warning');
    return;
  }

  const prevStatus = task.status;
  const nextStatus = checked ? 'completed' : 'in_progress';
  checkboxEl.disabled = true;

  try {
    const updated = await update('tasks', taskId, { status: nextStatus });
    projectState.tasks[idx] = { ...projectState.tasks[idx], ...updated, status: nextStatus };
    renderTasksTable();
    showToast(
      nextStatus === 'completed'
        ? `Đã đánh dấu hoàn thành: "${projectState.tasks[idx].title}"`
        : `Đã chuyển nhiệm vụ về trạng thái Đang làm.`,
      'success'
    );
  } catch (error) {
    checkboxEl.checked = prevStatus === 'completed';
    showToast(
      error && error.message ? error.message : 'Không thể cập nhật tiến độ nhiệm vụ.',
      'error'
    );
  } finally {
    checkboxEl.disabled = false;
  }
}

/* ---------- Gắn sự kiện cho Select, sơ đồ SVG và bảng Tasks ---------- */
function bindProjectEvents() {
  if (els.selector) {
    els.selector.addEventListener('change', () => {
      projectState.selectedProjectId = els.selector.value;
      projectState.activeSubjectFilter = null;
      const selected = projectState.projects.find((p) => p.id === projectState.selectedProjectId) || null;
      renderProjectHeader(selected);
      renderExtraSubjectFilters();
      syncSvgVisualState();
      renderTasksTable();
    });
  }

  if (els.svg) {
    els.svg.querySelectorAll('.st-svg-node').forEach((node) => {
      node.addEventListener('click', () => toggleSubjectFilter(node.dataset.subject));
      node.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleSubjectFilter(node.dataset.subject);
        }
      });
    });
  }

  if (els.svgResetBtn) {
    els.svgResetBtn.addEventListener('click', () => {
      projectState.activeSubjectFilter = null;
      syncSvgVisualState();
      renderTasksTable();
    });
  }

  if (els.tasksBody) {
    els.tasksBody.addEventListener('change', (event) => {
      const target = event.target;
      if (target && target.matches('[data-task-toggle]')) {
        handleTaskToggle(target.dataset.taskToggle, target.checked, target);
      }
    });
  }
}

/* ---------- Tải dữ liệu Dự án & Nhiệm vụ ---------- */
async function loadProjectsData() {
  if (!session) return;

  if (els.tasksTable) els.tasksTable.hidden = true;
  if (els.stateContainer) {
    els.stateContainer.className = '';
    els.stateContainer.hidden = false;
    renderState(els.stateContainer, 'loading', {
      title: 'Đang tải danh sách dự án và nhiệm vụ…',
      message: 'Đang đồng bộ sơ đồ liên môn S – T – E – M.'
    });
  }

  try {
    const [projects, tasks, subjects, users] = await Promise.all([
      getAll('projects'),
      getAll('tasks'),
      getAll('subjects'),
      getAll('users')
    ]);

    projectState.subjects = subjects;
    projectState.subjectsMap = new Map(subjects.map((s) => [s.id, s]));
    projectState.usersMap = new Map(users.map((u) => [u.id, u]));

    const visibleProjects = projects.filter((p) => p.status !== 'archived' && p.status !== 'pending');
    projectState.projects = visibleProjects;
    projectState.tasks = tasks;

    if (!visibleProjects.length) {
      if (els.selector) {
        els.selector.innerHTML = '<option value="">-- Chưa có dự án nào --</option>';
      }
      renderProjectHeader(null);
      if (els.tasksSummary) els.tasksSummary.textContent = '0 / 0 hoàn thành';
      if (els.stateContainer) {
        els.stateContainer.hidden = false;
        renderState(els.stateContainer, 'empty', {
          title: 'Chưa có dự án liên môn nào',
          message: 'Hiện chưa có dự án STEM nào đang mở cho lớp của bạn.'
        });
      }
      return;
    }

    // Ưu tiên chọn mặc định dự án đầu tiên mà học sinh đang đăng nhập có nhiệm vụ
    const myProjectIds = new Set(
      tasks.filter((t) => t.assignedTo === session.user.id).map((t) => t.projectId)
    );
    const preferred =
      visibleProjects.find((p) => myProjectIds.has(p.id) && p.status === 'active') ||
      visibleProjects.find((p) => myProjectIds.has(p.id)) ||
      visibleProjects[0];

    projectState.selectedProjectId = preferred.id;

    if (els.selector) {
      els.selector.innerHTML = visibleProjects
        .map((p) => {
          const mineTag = myProjectIds.has(p.id) ? ' · Đang tham gia' : '';
          const doneTag = p.status === 'completed' ? ' (Đã hoàn tất)' : '';
          return `<option value="${escapeHTML(p.id)}" ${p.id === preferred.id ? 'selected' : ''}>${escapeHTML(p.title)}${mineTag}${doneTag}</option>`;
        })
        .join('');
    }

    renderProjectHeader(preferred);
    renderExtraSubjectFilters();
    syncSvgVisualState();
    renderTasksTable();
  } catch (error) {
    if (els.stateContainer) {
      els.stateContainer.hidden = false;
      renderState(els.stateContainer, 'error', {
        title: 'Không thể tải dữ liệu Dự án Liên môn',
        message: error && error.message ? error.message : 'Đã xảy ra lỗi kết nối API.',
        actionText: 'Thử lại',
        onAction: () => loadProjectsData()
      });
    }
  }
}

if (session) {
  bindProjectEvents();
  loadProjectsData();
}
