/* =====================================================================
   StemQuest — js/leaderboard.js (SV2)
   Tổng hợp điểm theo bài nộp (scores + submissions), xếp hạng và vẽ Canvas
   Tương thích Light / Dark theme tokens trong css/style.css
   ===================================================================== */

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Đọc CSS token trực tiếp từ document.documentElement để Canvas tự đổi màu khi chuyển Dark Mode.
 */
function readCssTokens() {
  const styles = getComputedStyle(document.documentElement);
  const pick = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  return {
    bgBody: pick('--bg-body', '#F9F8F4'),
    bgSurface: pick('--bg-surface', '#FFFFFF'),
    bgSubtle: pick('--bg-subtle', '#F2F1EC'),
    borderColor: pick('--border-color', '#E5E3DC'),
    borderStrong: pick('--border-strong', '#CFCCC2'),
    textMain: pick('--text-main', '#18191B'),
    textMuted: pick('--text-muted', '#5C6066'),
    primary: pick('--primary', '#1D5BFF'),
    success: pick('--success', '#0F7B53'),
    stemS: pick('--stem-s', '#10B981'),
    stemT: pick('--stem-t', '#0EA5E9'),
    stemE: pick('--stem-e', '#F97316'),
    stemM: pick('--stem-m', '#8B5CF6'),
    fontSans: pick('--font-sans', 'Inter, system-ui, sans-serif'),
    fontMono: pick('--font-mono', 'JetBrains Mono, ui-monospace, monospace')
  };
}

/**
 * Sắp xếp danh sách bảng xếp hạng theo tổng điểm giảm dần, số sản phẩm hoàn thành, tên.
 */
export function rankScores(rows = []) {
  const sorted = [...rows].sort((a, b) => {
    const scoreDiff = (Number(b.totalScore) || 0) - (Number(a.totalScore) || 0);
    if (scoreDiff !== 0) return scoreDiff;
    const compDiff = (Number(b.completedProjects) || 0) - (Number(a.completedProjects) || 0);
    if (compDiff !== 0) return compDiff;
    return String(a.studentName || '').localeCompare(String(b.studentName || ''), 'vi');
  });

  return sorted.map((item, idx) => ({
    ...item,
    rank: idx + 1
  }));
}

/**
 * Tìm thứ hạng hiện tại của một học sinh trong danh sách đã xếp hạng.
 */
export function getStudentRank(rankedRows = [], studentId) {
  const found = rankedRows.find((r) => r.studentId === studentId);
  return found ? found.rank : null;
}

/**
 * Tổng hợp dữ liệu Bảng xếp hạng từ bảng scores (theo từng submissionId),
 * submissions, users, projects, challenges và tasks trong db.json.
 */
export function aggregateLeaderboard({
  users = [],
  scores = [],
  submissions = [],
  projects = [],
  challenges = [],
  tasks = []
} = {}) {
  const subById = new Map(submissions.map((s) => [s.id, s]));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const challengeById = new Map(challenges.map((c) => [c.id, c]));

  const projectSubjectsMap = new Map();
  tasks.forEach((t) => {
    if (!t.projectId || !t.subjectId) return;
    if (!projectSubjectsMap.has(t.projectId)) {
      projectSubjectsMap.set(t.projectId, new Set());
    }
    projectSubjectsMap.get(t.projectId).add(t.subjectId);
  });
  projects.forEach((p) => {
    if (Array.isArray(p.subjects) && p.subjects.length) {
      if (!projectSubjectsMap.has(p.id)) {
        projectSubjectsMap.set(p.id, new Set());
      }
      p.subjects.forEach((sid) => projectSubjectsMap.get(p.id).add(sid));
    }
  });

  const rowsByStudent = new Map();

  users
    .filter((u) => u.role === 'student' && u.status !== 'archived')
    .forEach((student) => {
      rowsByStudent.set(student.id, {
        id: student.id,
        studentId: student.id,
        studentName: student.fullName || student.username || student.id,
        classId: student.classId || 'Chưa phân lớp',
        totalScore: 0,
        projectScore: 0,
        challengeScore: 0,
        completedProjects: 0,
        subjectId: '',
        bySubject: {},
        updatedAt: ''
      });
    });

  scores.forEach((sc) => {
    const sid = sc.studentId;
    if (!sid) return;
    if (!rowsByStudent.has(sid)) {
      const fallbackUser = users.find((u) => u.id === sid);
      rowsByStudent.set(sid, {
        id: sid,
        studentId: sid,
        studentName: fallbackUser?.fullName || fallbackUser?.username || sid,
        classId: fallbackUser?.classId || 'Chung',
        totalScore: 0,
        projectScore: 0,
        challengeScore: 0,
        completedProjects: 0,
        subjectId: '',
        bySubject: {},
        updatedAt: ''
      });
    }

    const row = rowsByStudent.get(sid);
    const pts = Math.max(0, Number(sc.score) || 0);
    row.totalScore += pts;

    const sub = sc.submissionId ? subById.get(sc.submissionId) : null;
    if (sub && sub.type === 'challenge') {
      row.challengeScore += pts;
      const ch = challengeById.get(sub.targetId);
      if (ch && ch.subjectId) {
        row.bySubject[ch.subjectId] = (row.bySubject[ch.subjectId] || 0) + pts;
      }
      if (sub.status !== 'rejected' && (pts > 0 || sub.status === 'completed')) {
        row.completedProjects += 1;
      }
    } else if (sub && sub.type === 'project') {
      row.projectScore += pts;
      const proj = projectById.get(sub.targetId);
      const subjSet = proj ? projectSubjectsMap.get(proj.id) : null;
      if (subjSet && subjSet.size) {
        const share = pts / subjSet.size;
        subjSet.forEach((subId) => {
          row.bySubject[subId] = (row.bySubject[subId] || 0) + share;
        });
      }
      if (sub.status !== 'rejected' && (pts > 0 || sub.status === 'completed')) {
        row.completedProjects += 1;
      }
    } else {
      row.projectScore += pts;
      if (pts > 0) row.completedProjects += 1;
    }

    if (sc.updatedAt && (!row.updatedAt || sc.updatedAt > row.updatedAt)) {
      row.updatedAt = sc.updatedAt;
    }
  });

  // Chọn môn nổi bật (điểm cao nhất) cho mỗi học sinh
  rowsByStudent.forEach((row) => {
    let bestSubj = '';
    let bestPts = -1;
    Object.entries(row.bySubject).forEach(([subId, pts]) => {
      if (pts > bestPts) {
        bestPts = pts;
        bestSubj = subId;
      }
    });
    row.subjectId = bestSubj;
    row.totalScore = Math.round(row.totalScore);
    row.projectScore = Math.round(row.projectScore);
    row.challengeScore = Math.round(row.challengeScore);
  });

  return rankScores([...rowsByStudent.values()]);
}

/**
 * Thống kê tóm tắt trên KPI strip của BXH.
 */
export function computeClassSummary(rows = []) {
  const totalStudents = rows.length;
  if (!totalStudents) {
    return { totalStudents: 0, averageScore: 0, highestScore: 0, totalCompleted: 0 };
  }
  const sum = rows.reduce((acc, r) => acc + (Number(r.totalScore) || 0), 0);
  const highestScore = Math.max(...rows.map((r) => Number(r.totalScore) || 0));
  const totalCompleted = rows.reduce((acc, r) => acc + (Number(r.completedProjects) || 0), 0);
  return {
    totalStudents,
    averageScore: Math.round(sum / totalStudents),
    highestScore,
    totalCompleted
  };
}

/**
 * Tổng hợp điểm theo từng môn STEM để hiển thị chú giải.
 */
export function computeSubjectBreakdown(rows = [], subjects = []) {
  const sums = new Map(subjects.map((s) => [s.id, 0]));
  rows.forEach((r) => {
    if (r.bySubject && Object.keys(r.bySubject).length) {
      Object.entries(r.bySubject).forEach(([sid, val]) => {
        if (sums.has(sid)) sums.set(sid, sums.get(sid) + val);
      });
    } else if (r.subjectId && sums.has(r.subjectId)) {
      sums.set(r.subjectId, sums.get(r.subjectId) + (Number(r.totalScore) || 0));
    }
  });
  return subjects.map((s) => ({
    ...s,
    totalScore: Math.round(sums.get(s.id) || 0)
  }));
}

/**
 * Vẽ vòng tròn tiến độ (Progress Ring) bằng Canvas 2D.
 */
export function drawProgressRing(canvas, percent = 0, options = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const tokens = readCssTokens();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = options.size || 104;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 10;
  const lineWidth = options.lineWidth || 9;

  ctx.clearRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = tokens.bgSubtle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  if (clamped > 0) {
    const start = -Math.PI / 2;
    const end = start + (Math.PI * 2 * clamped) / 100;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, start, end);
    ctx.strokeStyle = options.color || tokens.primary;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.fillStyle = tokens.textMain;
  ctx.font = `700 ${Math.round(size * 0.2)}px ${tokens.fontMono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.round(clamped)}%`, cx, cy);
}

/**
 * Vẽ biểu đồ cột Bảng xếp hạng bằng HTML5 Canvas 2D (hỗ trợ stacked bar & click/hover).
 * Trả về danh sách vùng hitRegion để hiển thị tooltip chi tiết.
 */
export function drawLeaderboardChart(canvas, rows = [], options = {}) {
  if (!canvas) return [];
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  const tokens = readCssTokens();
  const metric = options.metric || 'totalScore';
  const list = rows.slice(0, options.maxBars || 10);

  const wrap = canvas.parentElement;
  const wrapWidth = wrap ? Math.max(320, wrap.clientWidth - 28) : 760;
  const width = Math.max(540, wrapWidth);
  const height = 310;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  if (!list.length) {
    ctx.fillStyle = tokens.textMuted;
    ctx.font = `500 14px ${tokens.fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('Chưa có dữ liệu điểm phù hợp để vẽ biểu đồ', width / 2, height / 2);
    return [];
  }

  const pad = { top: 28, right: 20, bottom: 58, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const getValue = (item) => {
    if (metric === 'projectScore') return Number(item.projectScore) || 0;
    if (metric === 'challengeScore') return Number(item.challengeScore) || 0;
    return Number(item.totalScore) || 0;
  };

  const maxRaw = Math.max(...list.map(getValue), 20);
  const niceStep = Math.ceil(maxRaw / 4 / 10) * 10 || 10;
  const yMax = Math.max(40, niceStep * 4);

  // Vẽ lưới ngang và trục Y
  ctx.lineWidth = 1;
  ctx.font = `500 11px ${tokens.fontMono}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= 4; i += 1) {
    const val = (yMax / 4) * i;
    const y = pad.top + plotH - (plotH * val) / yMax;

    ctx.beginPath();
    ctx.strokeStyle = i === 0 ? tokens.borderStrong : tokens.borderColor;
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();

    ctx.fillStyle = tokens.textMuted;
    ctx.fillText(String(Math.round(val)), pad.left - 8, y);
  }

  const slotW = plotW / list.length;
  const barW = Math.min(48, Math.max(20, slotW * 0.56));
  const hitRegions = [];

  list.forEach((item, idx) => {
    const xCenter = pad.left + slotW * idx + slotW / 2;
    const xBar = xCenter - barW / 2;
    const baseY = pad.top + plotH;

    if (metric === 'totalScore') {
      const projVal = Number(item.projectScore) || 0;
      const chalVal = Number(item.challengeScore) || 0;
      const totalVal = Math.max(0, Number(item.totalScore) || 0);

      const projH = (plotH * projVal) / yMax;
      const chalH = (plotH * chalVal) / yMax;
      const totalH = Math.max(2, projH + chalH);

      if (projH > 0) {
        ctx.fillStyle = tokens.primary;
        ctx.fillRect(xBar, baseY - projH, barW, projH);
      }
      if (chalH > 0) {
        ctx.fillStyle = tokens.stemS;
        ctx.fillRect(xBar, baseY - projH - chalH, barW, chalH);
      }
      if (projH === 0 && chalH === 0 && totalVal === 0) {
        ctx.fillStyle = tokens.borderStrong;
        ctx.fillRect(xBar, baseY - 2, barW, 2);
      }

      ctx.fillStyle = tokens.textMain;
      ctx.font = `700 11px ${tokens.fontMono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(totalVal), xCenter, baseY - totalH - 4);

      hitRegions.push({
        x: xBar - 4,
        y: pad.top,
        w: barW + 8,
        h: plotH + 26,
        entry: item
      });
    } else {
      const val = getValue(item);
      const barH = val > 0 ? Math.max(3, (plotH * val) / yMax) : 2;
      ctx.fillStyle = metric === 'challengeScore' ? tokens.stemS : tokens.primary;
      ctx.fillRect(xBar, baseY - barH, barW, barH);

      ctx.fillStyle = tokens.textMain;
      ctx.font = `700 11px ${tokens.fontMono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(val), xCenter, baseY - barH - 4);

      hitRegions.push({
        x: xBar - 4,
        y: pad.top,
        w: barW + 8,
        h: plotH + 26,
        entry: item
      });
    }

    // Nhãn trục X (tên ngắn + hạng)
    const parts = String(item.studentName || '').trim().split(/\s+/);
    const shortName = parts.length > 1 ? parts[parts.length - 1] : parts[0] || item.studentId;
    ctx.fillStyle = idx < 3 ? tokens.primary : tokens.textMain;
    ctx.font = `600 11px ${tokens.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(shortName.slice(0, 10), xCenter, baseY + 8);

    ctx.fillStyle = tokens.textMuted;
    ctx.font = `500 10px ${tokens.fontMono}`;
    ctx.fillText(`#${item.rank} · ${item.classId}`, xCenter, baseY + 25);
  });

  return hitRegions;
}

/**
 * Gắn tooltip tương tác khi rê chuột hoặc bấm vào cột trên Canvas BXH.
 */
export function bindLeaderboardTooltip(canvas, tooltipEl, getRegions, onBarSelect) {
  if (!canvas || !tooltipEl) return;

  const findRegion = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * (canvas.clientWidth || rect.width);
    const y = ((clientY - rect.top) / rect.height) * (canvas.clientHeight || rect.height);
    const regions = getRegions() || [];
    return {
      region: regions.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) || null,
      relX: clientX - rect.left,
      relY: clientY - rect.top
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const { region, relX, relY } = findRegion(event.clientX, event.clientY);
    if (!region) {
      tooltipEl.classList.add('hidden');
      canvas.style.cursor = 'default';
      return;
    }

    const e = region.entry;
    canvas.style.cursor = 'pointer';
    tooltipEl.innerHTML =
      `<strong>#${escapeHTML(e.rank)} · ${escapeHTML(e.studentName)}</strong>` +
      `Lớp: ${escapeHTML(e.classId)}<br>` +
      `Tổng điểm: <b>${escapeHTML(e.totalScore)} đ</b><br>` +
      `Dự án: ${escapeHTML(e.projectScore)} đ · Thử thách: ${escapeHTML(e.challengeScore)} đ<br>` +
      `Bài đạt điểm: ${escapeHTML(e.completedProjects)}`;
    tooltipEl.classList.remove('hidden');

    const wrap = canvas.parentElement;
    const maxLeft = wrap ? wrap.clientWidth - 230 : relX + 12;
    tooltipEl.style.left = `${Math.max(8, Math.min(maxLeft, relX + 14))}px`;
    tooltipEl.style.top = `${Math.max(8, relY - 12)}px`;
  });

  canvas.addEventListener('mouseleave', () => {
    tooltipEl.classList.add('hidden');
  });

  if (typeof onBarSelect === 'function') {
    canvas.addEventListener('click', (event) => {
      const { region } = findRegion(event.clientX, event.clientY);
      if (region) onBarSelect(region.entry);
    });
  }
}
