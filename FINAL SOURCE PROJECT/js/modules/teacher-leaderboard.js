/* =====================================================================
   StemQuest — js/modules/teacher-leaderboard.js (SV2)
   Bảng xếp hạng STEM · Podium Top 3 · Biểu đồ Canvas (Light/Dark) ·
   Tooltip tương tác · Lọc theo lớp/môn/tiêu chí · Xuất CSV
   ===================================================================== */
import { getAll } from '../api.js';
import { initApp, escapeHTML, renderState, showToast, debounce } from '../main.js';
import { applySubjectColors } from './subjects.js';
import {
  aggregateLeaderboard,
  computeClassSummary,
  computeSubjectBreakdown,
  drawLeaderboardChart,
  bindLeaderboardTooltip
} from '../leaderboard.js';

const session = initApp({
  allowedRoles: ['teacher', 'admin'],
  pageTitle: 'Bảng xếp hạng STEM',
  activeNav: 'teacher-leaderboard'
});

if (session) {
  const els = {
    totalStudents: document.getElementById('lb-total-students'),
    avgScore: document.getElementById('lb-avg-score'),
    maxScore: document.getElementById('lb-max-score'),
    leaderName: document.getElementById('lb-leader-name'),
    totalCompleted: document.getElementById('lb-total-completed'),
    classFilter: document.getElementById('lb-class-filter'),
    subjectFilter: document.getElementById('lb-subject-filter'),
    metricTabs: [...document.querySelectorAll('.tc-filter-tab[data-metric]')],
    searchInput: document.getElementById('lb-search'),
    stateBox: document.getElementById('lb-state'),
    podium: document.getElementById('lb-podium'),
    canvas: document.getElementById('leaderboard-canvas'),
    tooltip: document.getElementById('lb-canvas-tooltip'),
    subjectLegend: document.getElementById('lb-subject-legend'),
    tbody: document.getElementById('lb-tbody'),
    exportBtn: document.getElementById('lb-export-btn')
  };

  const state = {
    rankedAll: [],
    filtered: [],
    subjects: [],
    subjectsById: new Map(),
    hitRegions: [],
    classFilter: '',
    subjectFilter: '',
    metric: 'totalScore',
    keyword: ''
  };

  const populateFilters = () => {
    const classes = [...new Set(state.rankedAll.map((r) => r.classId).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'vi', { numeric: true })
    );
    els.classFilter.innerHTML =
      `<option value="">Tất cả lớp (${classes.length})</option>` +
      classes.map((c) => `<option value="${escapeHTML(c)}">Lớp ${escapeHTML(c)}</option>`).join('');

    els.subjectFilter.innerHTML =
      `<option value="">Mọi lĩnh vực S-T-E-M</option>` +
      state.subjects
        .map(
          (s) =>
            `<option value="${escapeHTML(s.id)}">${escapeHTML(s.code)} · ${escapeHTML(s.name)}</option>`
        )
        .join('');
  };

  const renderLeaderboard = () => {
    const kw = state.keyword.trim().toLowerCase();
    const filtered = state.rankedAll
      .filter((r) => {
        if (state.classFilter && r.classId !== state.classFilter) return false;
        if (state.subjectFilter) {
          const hasPts = (r.bySubject?.[state.subjectFilter] || 0) > 0;
          if (r.subjectId !== state.subjectFilter && !hasPts) return false;
        }
        if (!kw) return true;
        return `${r.studentName} ${r.classId}`.toLowerCase().includes(kw);
      })
      .sort((a, b) => {
        const diff = (Number(b[state.metric]) || 0) - (Number(a[state.metric]) || 0);
        if (diff !== 0) return diff;
        return a.rank - b.rank;
      });

    state.filtered = filtered;

    const summary = computeClassSummary(filtered);
    els.totalStudents.textContent = String(summary.totalStudents);
    els.avgScore.textContent = String(summary.averageScore);
    els.maxScore.textContent = String(summary.highestScore);
    els.leaderName.textContent = filtered[0] ? `Dẫn đầu: ${filtered[0].studentName}` : 'Chưa có dữ liệu';
    els.totalCompleted.textContent = String(summary.totalCompleted);

    if (!filtered.length) {
      els.podium.innerHTML = '';
      els.tbody.innerHTML = '';
      state.hitRegions = drawLeaderboardChart(els.canvas, [], { metric: state.metric });
      renderState(els.stateBox, 'empty', {
        title: 'Không có học sinh nào khớp bộ lọc',
        message: 'Thử chọn "Tất cả lớp" hoặc xóa từ khóa tìm kiếm.'
      });
      return;
    }

    els.stateBox.innerHTML = '';

    // Podium Top 3
    els.podium.innerHTML = filtered
      .slice(0, 3)
      .map((entry, idx) => {
        const subj = state.subjectsById.get(entry.subjectId);
        return `
          <article class="lb-podium-card ${idx === 0 ? 'is-first' : ''}">
            <div class="flex-between">
              <span class="lb-rank-badge">HẠNG #${idx + 1}${entry.rank !== idx + 1 ? ` (Chung #${entry.rank})` : ''}</span>
              ${
                subj
                  ? `<span class="subject-tag" data-code="${escapeHTML(subj.code)}">${escapeHTML(subj.code)} · ${escapeHTML(subj.name)}</span>`
                  : '<span class="role-tag">STEM Tổng hợp</span>'
              }
            </div>
            <div>
              <strong>${escapeHTML(entry.studentName)}</strong>
              <div class="text-small text-muted">Lớp ${escapeHTML(entry.classId)} · ${entry.completedProjects} bài đạt điểm</div>
            </div>
            <div class="lb-podium-score">
              ${Number(entry[state.metric]) || 0} <span class="lb-score-unit">điểm</span>
            </div>
          </article>
        `;
      })
      .join('');

    // Vẽ biểu đồ Canvas & chú giải S-T-E-M
    state.hitRegions = drawLeaderboardChart(els.canvas, filtered, {
      metric: state.metric,
      maxBars: 10
    });

    const breakdown = computeSubjectBreakdown(filtered, state.subjects);
    els.subjectLegend.innerHTML = breakdown
      .map(
        (b) =>
          `<span class="subject-tag" data-code="${escapeHTML(b.code)}">${escapeHTML(b.code)} · ${escapeHTML(b.name)}: <b class="mono">${b.totalScore}đ</b></span>`
      )
      .join('');

    // Bảng đầy đủ
    els.tbody.innerHTML = filtered
      .map((r) => {
        const subj = state.subjectsById.get(r.subjectId);
        return `
          <tr data-stu-id="${escapeHTML(r.studentId)}">
            <td data-label="Hạng" class="mono"><strong>#${r.rank}</strong></td>
            <td data-label="Học sinh"><strong>${escapeHTML(r.studentName)}</strong></td>
            <td data-label="Lớp">${escapeHTML(r.classId)}</td>
            <td data-label="Thế mạnh">
              ${
                subj
                  ? `<span class="subject-tag" data-code="${escapeHTML(subj.code)}">${escapeHTML(subj.code)} · ${escapeHTML(subj.name)}</span>`
                  : '<span class="text-muted text-small">Chưa nổi bật</span>'
              }
            </td>
            <td data-label="Dự án" class="mono">${r.projectScore}</td>
            <td data-label="Thử thách" class="mono">${r.challengeScore}</td>
            <td data-label="Bài đạt" class="mono">${r.completedProjects}</td>
            <td data-label="Tổng điểm" class="text-right mono"><strong>${r.totalScore} đ</strong></td>
          </tr>
        `;
      })
      .join('');
  };

  const exportCsv = () => {
    if (!state.filtered.length) {
      showToast('Không có dữ liệu để xuất CSV.', 'warning');
      return;
    }
    const headers = ['Hang', 'HoTen', 'Lop', 'MonNoiBat', 'DiemDuAn', 'DiemThuThach', 'BaiDatDiem', 'TongDiem'];
    const csvEscape = (val) => {
      const text = String(val ?? '');
      const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text; // chặn Excel chạy công thức
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = state.filtered.map((r) => {
      const subj = state.subjectsById.get(r.subjectId);
      return [
        r.rank,
        r.studentName,
        r.classId,
        subj ? `${subj.code} - ${subj.name}` : 'Chua xac dinh',
        r.projectScore,
        r.challengeScore,
        r.completedProjects,
        r.totalScore
      ]
        .map(csvEscape)
        .join(',');
    });
    const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stemquest-leaderboard-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${state.filtered.length} dòng ra tệp CSV.`, 'success');
  };

  const loadData = async () => {
    renderState(els.stateBox, 'loading', { title: 'Đang tổng hợp bảng xếp hạng...' });
    try {
      const [users, scores, submissions, projects, challenges, tasks, subjects] = await Promise.all([
        getAll('users'),
        getAll('scores'),
        getAll('submissions'),
        getAll('projects'),
        getAll('challenges'),
        getAll('tasks'),
        getAll('subjects')
      ]);

      applySubjectColors(subjects);
      state.subjects = subjects;
      state.subjectsById = new Map(subjects.map((s) => [s.id, s]));
      state.rankedAll = aggregateLeaderboard({
        users,
        scores,
        submissions,
        projects,
        challenges,
        tasks
      });

      populateFilters();
      renderLeaderboard();
    } catch (err) {
      renderState(els.stateBox, 'error', {
        title: 'Không thể tải Bảng xếp hạng',
        message: err.message || 'Lỗi kết nối API.',
        actionText: 'Thử lại',
        onAction: loadData
      });
    }
  };

  bindLeaderboardTooltip(
    els.canvas,
    els.tooltip,
    () => state.hitRegions,
    (entry) => {
      const row = els.tbody.querySelector(`tr[data-stu-id="${CSS.escape(entry.studentId)}"]`);
      if (row) {
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast(`#${entry.rank} ${entry.studentName}: ${entry.totalScore} điểm.`, 'info');
      }
    }
  );

  els.classFilter.addEventListener('change', () => {
    state.classFilter = els.classFilter.value;
    renderLeaderboard();
  });

  els.subjectFilter.addEventListener('change', () => {
    state.subjectFilter = els.subjectFilter.value;
    renderLeaderboard();
  });

  els.metricTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.metric = tab.dataset.metric || 'totalScore';
      els.metricTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderLeaderboard();
    });
  });

  els.searchInput.addEventListener(
    'input',
    debounce(() => {
      state.keyword = els.searchInput.value;
      renderLeaderboard();
    }, 200)
  );

  els.exportBtn.addEventListener('click', exportCsv);

  document.addEventListener('themechange', () => {
    state.hitRegions = drawLeaderboardChart(els.canvas, state.filtered, {
      metric: state.metric,
      maxBars: 10
    });
  });

  window.addEventListener(
    'resize',
    debounce(() => {
      state.hitRegions = drawLeaderboardChart(els.canvas, state.filtered, {
        metric: state.metric,
        maxBars: 10
      });
    }, 180)
  );

  loadData();
}
