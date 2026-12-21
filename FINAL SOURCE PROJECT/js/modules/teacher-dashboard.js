/* =====================================================================
   StemQuest — js/modules/teacher-dashboard.js (SV2)
   Bảng điều khiển Giáo viên: KPI · Hàng đợi chấm bài · Progress Ring ·
   Top học sinh · Dự án STEM đang triển khai
   ===================================================================== */
import { getAll } from '../api.js';
import { initApp, escapeHTML, statusBadge, formatDate, renderState } from '../main.js';
import { applySubjectColors } from './subjects.js';
import { aggregateLeaderboard, computeClassSummary, drawProgressRing } from '../leaderboard.js';

const session = initApp({
  allowedRoles: ['teacher', 'admin'],
  pageTitle: 'Tổng quan Giáo viên',
  activeNav: 'teacher-dashboard'
});

if (session) {
  const els = {
    welcome: document.getElementById('teacher-welcome'),
    state: document.getElementById('dashboard-state'),
    mainGrid: document.getElementById('dashboard-main-grid'),
    kpiProjects: document.getElementById('kpi-projects'),
    kpiProjectsMeta: document.getElementById('kpi-projects-meta'),
    kpiPending: document.getElementById('kpi-pending'),
    kpiPendingMeta: document.getElementById('kpi-pending-meta'),
    kpiChallenges: document.getElementById('kpi-challenges'),
    kpiChallengesMeta: document.getElementById('kpi-challenges-meta'),
    kpiAvgScore: document.getElementById('kpi-avg-score'),
    kpiAvgMeta: document.getElementById('kpi-avg-meta'),
    pendingBody: document.getElementById('pending-submissions-body'),
    ringCanvas: document.getElementById('grading-progress-canvas'),
    ratioText: document.getElementById('grading-ratio-text'),
    taskCompText: document.getElementById('task-completion-text'),
    topList: document.getElementById('top-students-list'),
    projectsGrid: document.getElementById('recent-projects-grid')
  };

  if (els.welcome) {
    els.welcome.textContent = `Xin chào ${session.user.fullName} — theo dõi lớp học STEM, hàng đợi chấm bài và tiến độ học sinh.`;
  }

  let currentGradingPct = 0;

  const loadDashboard = async () => {
    renderState(els.state, 'loading', { title: 'Đang tổng hợp dữ liệu giảng dạy...' });
    els.mainGrid.classList.add('hidden');

    try {
      const [users, subjects, projects, tasks, challenges, submissions, scores] = await Promise.all([
        getAll('users'),
        getAll('subjects'),
        getAll('projects'),
        getAll('tasks'),
        getAll('challenges'),
        getAll('submissions'),
        getAll('scores')
      ]);

      applySubjectColors(subjects);
      els.state.innerHTML = '';
      els.mainGrid.classList.remove('hidden');

      const usersById = new Map(users.map((u) => [u.id, u]));
      const subjectsById = new Map(subjects.map((s) => [s.id, s]));
      const projectsById = new Map(projects.map((p) => [p.id, p]));
      const challengesById = new Map(challenges.map((c) => [c.id, c]));

      const activeProjects = projects.filter((p) => p.status === 'active');
      const nonArchivedProjects = projects.filter((p) => p.status !== 'archived');
      const pendingSubs = submissions
        .filter((s) => s.status === 'pending')
        .sort((a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime());
      const activeChallenges = challenges.filter((c) => c.status === 'active');

      const leaderboard = aggregateLeaderboard({
        users,
        scores,
        submissions,
        projects,
        challenges,
        tasks
      });
      const summary = computeClassSummary(leaderboard);

      els.kpiProjects.textContent = String(activeProjects.length);
      els.kpiProjectsMeta.textContent = `Trên tổng ${nonArchivedProjects.length} dự án chưa lưu trữ`;
      els.kpiPending.textContent = String(pendingSubs.length);
      els.kpiPendingMeta.textContent =
        pendingSubs.length > 0 ? 'Cần xem xét & chấm rubric' : 'Đã chấm hết hàng đợi';
      els.kpiPendingMeta.className = `tc-kpi-meta ${pendingSubs.length > 0 ? 'is-warn' : 'is-up'}`;
      els.kpiChallenges.textContent = String(activeChallenges.length);
      els.kpiChallengesMeta.textContent = `${challenges.filter((c) => c.status !== 'archived').length} thử thách khả dụng`;
      els.kpiAvgScore.textContent = String(summary.averageScore);
      els.kpiAvgMeta.textContent = `Cao nhất: ${summary.highestScore} đ (${summary.totalStudents} HS)`;

      // Bảng bài nộp chờ chấm
      if (!pendingSubs.length) {
        els.pendingBody.innerHTML =
          `<tr><td colspan="5" class="text-muted" style="text-align:center;padding:1.25rem">Không có bài nộp nào đang chờ chấm.</td></tr>`;
      } else {
        els.pendingBody.innerHTML = pendingSubs
          .slice(0, 6)
          .map((sub) => {
            const stu = usersById.get(sub.studentId);
            const target =
              sub.type === 'challenge'
                ? challengesById.get(sub.targetId)
                : projectsById.get(sub.targetId);
            const targetLabel = target?.title || sub.targetId || 'Sản phẩm STEM';
            const typeLabel = sub.type === 'challenge' ? 'Thử thách' : 'Dự án';
            return `
              <tr>
                <td data-label="Học sinh">
                  <strong>${escapeHTML(stu?.fullName || sub.studentId)}</strong>
                  <div class="text-small text-muted">${escapeHTML(stu?.classId || 'Chung')}</div>
                </td>
                <td data-label="Nội dung">
                  <div>${escapeHTML(targetLabel)}</div>
                  <div class="text-small text-muted">${typeLabel}</div>
                </td>
                <td data-label="Nộp lúc" class="mono">${escapeHTML(formatDate(sub.submittedAt, true))}</td>
                <td data-label="Trạng thái">${statusBadge(sub.status)}</td>
                <td data-label="Thao tác" class="cell-actions">
                  <a class="btn btn-primary btn-sm" href="./teacher-grading.html?sub=${encodeURIComponent(sub.id)}">Chấm ngay</a>
                </td>
              </tr>
            `;
          })
          .join('');
      }

      // Progress ring + Top 5 học sinh
      const totalSubs = submissions.length;
      const doneSubs = submissions.filter((s) => s.status !== 'pending').length;
      currentGradingPct = totalSubs ? Math.round((doneSubs / totalSubs) * 100) : 100;
      drawProgressRing(els.ringCanvas, currentGradingPct);

      els.ratioText.textContent = `${doneSubs} / ${totalSubs} bài đã xử lý`;
      const doneTasks = tasks.filter((t) => t.status === 'completed').length;
      els.taskCompText.textContent = `${doneTasks}/${tasks.length} nhiệm vụ S-T-E-M hoàn thành`;

      const top5 = leaderboard.slice(0, 5);
      if (!top5.length) {
        els.topList.innerHTML = '<p class="text-muted text-small mb-0">Chưa có dữ liệu điểm học sinh.</p>';
      } else {
        els.topList.innerHTML = top5
          .map(
            (r, idx) => `
              <div class="tc-top-row">
                <div>
                  <span class="tc-rank-num ${idx < 3 ? 'is-top' : ''} mono">#${r.rank}</span>
                  <strong>${escapeHTML(r.studentName)}</strong>
                  <span class="text-small text-muted">(${escapeHTML(r.classId)})</span>
                </div>
                <span class="mono"><strong>${r.totalScore}</strong> đ</span>
              </div>
            `
          )
          .join('');
      }

      // Dự án STEM gần đây
      if (!activeProjects.length) {
        els.projectsGrid.innerHTML =
          '<p class="text-muted mb-0">Chưa có dự án nào đang mở. Nhấn "+ Thiết kế dự án" để tạo mới.</p>';
      } else {
        els.projectsGrid.innerHTML = activeProjects
          .slice(0, 3)
          .map((p) => {
            const pTasks = tasks.filter((t) => t.projectId === p.id);
            const pDone = pTasks.filter((t) => t.status === 'completed').length;
            const pct = pTasks.length ? Math.round((pDone / pTasks.length) * 100) : 0;

            const subjIds =
              Array.isArray(p.subjects) && p.subjects.length
                ? p.subjects
                : [...new Set(pTasks.map((t) => t.subjectId).filter(Boolean))];
            const tagsHTML = subjIds
              .map((sid) => subjectsById.get(sid))
              .filter(Boolean)
              .map(
                (subj) =>
                  `<span class="subject-tag" data-code="${escapeHTML(subj.code)}">${escapeHTML(subj.code)} · ${escapeHTML(subj.name)}</span>`
              )
              .join('');

            return `
              <article class="tc-project-card">
                <div class="tc-project-head">
                  <div>
                    <div class="text-small text-muted mono">${escapeHTML(p.classId ? `Lớp ${p.classId}` : 'Liên lớp')} · ${Array.isArray(p.phases) ? p.phases.length : 3} giai đoạn</div>
                    <h3 class="tc-project-title">${escapeHTML(p.title)}</h3>
                  </div>
                  ${statusBadge(p.status)}
                </div>
                <p class="tc-muted-copy mb-0">${escapeHTML(p.description || '')}</p>
                <div class="tc-stem-tags">${tagsHTML}</div>
                <div>
                  <div class="tc-progress-meta">
                    <span>Tiến độ nhiệm vụ</span>
                    <span class="mono">${pDone}/${pTasks.length} (${pct}%)</span>
                  </div>
                  <div class="progress"><span style="width:${pct}%"></span></div>
                </div>
                <div class="tc-card-foot">
                  <span class="text-small text-muted">Tạo: ${escapeHTML(formatDate(p.createdAt))}</span>
                  <a class="btn btn-secondary btn-sm" href="./teacher-project-design.html?edit=${encodeURIComponent(p.id)}">Chỉnh sửa</a>
                </div>
              </article>
            `;
          })
          .join('');
      }
    } catch (err) {
      els.mainGrid.classList.add('hidden');
      renderState(els.state, 'error', {
        title: 'Không thể tải Bảng điều khiển Giáo viên',
        message: err.message || 'Vui lòng kiểm tra kết nối API hoặc JSON Server.',
        actionText: 'Thử lại',
        onAction: loadDashboard
      });
    }
  };

  document.addEventListener('themechange', () => {
    drawProgressRing(els.ringCanvas, currentGradingPct);
  });

  loadDashboard();
}
