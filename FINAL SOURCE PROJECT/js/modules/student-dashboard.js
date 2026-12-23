/* =====================================================================
   StemQuest — js/modules/student-dashboard.js (SV1)
   Bảng điều khiển Học sinh:
   - 4 chỉ số KPI (Dự án, Nhiệm vụ hoàn thành, Thử thách đã giải, Tổng điểm)
   - Biểu đồ vòng tròn tiến độ Canvas 2D (hỗ trợ Retina + phân bổ S-T-E-M)
   - Bộ thẻ Flashcard 3D lật 2 mặt ôn tập kiến thức liên môn
   - Danh sách Huy hiệu (Đã mở khóa / Đang phấn đấu) + 3 trạng thái dữ liệu
   ===================================================================== */
import { getAll, getById } from '../api.js';
import {
  initApp,
  escapeHTML,
  renderState
} from '../main.js';

const session = initApp({
  allowedRoles: ['student'],
  pageTitle: 'Bảng điều khiển Học sinh',
  activeNav: 'student-dashboard'
});

/* ---------- Bộ 8 thẻ Flashcard khái niệm liên môn S-T-E-M ---------- */
const STEM_FLASHCARDS = [
  {
    code: 'S',
    subjectName: 'Khoa học',
    question: 'Vì sao viên nước đá lại nổi trên mặt nước lỏng dù cùng là phân tử H₂O?',
    answer: 'Khi nước đóng băng, liên kết hiđrô sắp xếp thành mạng tinh thể rỗng làm thể tích tăng ~9%. Khối lượng riêng của đá (~0,92 g/cm³) nhỏ hơn nước lỏng (1,00 g/cm³) nên lực đẩy Ác-si-mét nâng viên đá nổi.'
  },
  {
    code: 'T',
    subjectName: 'Công nghệ',
    question: 'Quang trở (LDR) trong mạch đèn LED tự bật khi trời tối hoạt động theo nguyên lý nào?',
    answer: 'Điện trở của LDR giảm mạnh khi có ánh sáng chiếu vào và tăng cao trong bóng tối. Kết hợp với điện trở cố định 10 kΩ tạo thành mạch chia áp để tự động kích ngưỡng bật đèn LED khi trời tối.'
  },
  {
    code: 'E',
    subjectName: 'Kỹ thuật',
    question: 'Tại sao cầu chịu lực từ que kem thường sử dụng kết cấu giàn tam giác (truss)?',
    answer: 'Tam giác là đa giác phẳng duy nhất không thể tự biến dạng góc khi các cạnh giữ nguyên chiều dài, giúp chuyển mô-men uốn thành lực kéo/nén dọc thanh, tăng tỉ lệ tải trọng trên khối lượng.'
  },
  {
    code: 'M',
    subjectName: 'Toán học',
    question: 'Làm thế nào ước lượng chiều cao cột cờ sân trường chỉ bằng một thước dây khi trời nắng?',
    answer: 'Các tia nắng mặt trời coi như song song tạo thành hai tam giác vuông đồng dạng giữa vật và bóng nắng: h_cờ / bóng_cờ = h_người / bóng_người ⇒ h_cờ = h_người × (bóng_cờ / bóng_người).'
  },
  {
    code: 'S',
    subjectName: 'Khoa học',
    question: 'Than hoạt tính trong dự án Bộ lọc nước mini có vai trò gì khác so với lớp cát và sỏi?',
    answer: 'Sỏi và cát chỉ giữ lại cặn lơ lửng kích thước lớn theo cơ chế lọc cơ học, còn than hoạt tính có cấu trúc mao quản rỗng diện tích bề mặt rất lớn giúp hấp phụ mùi, màu và tạp chất hòa tan.'
  },
  {
    code: 'T',
    subjectName: 'Công nghệ',
    question: 'Vì sao hệ thống Vườn rau thủy canh tự động cần giám sát chặt độ pH (5.5 – 6.5)?',
    answer: 'Độ pH quyết định khả năng hòa tan của các ion khoáng. Nếu pH quá cao hoặc quá thấp, rễ cây không thể hấp thụ sắt, canxi và vi lượng (hiện tượng khóa dinh dưỡng) dù dung dịch vẫn đủ phân.'
  },
  {
    code: 'E',
    subjectName: 'Kỹ thuật',
    question: 'Hai nguyên tắc cơ bản nhất giúp Tháp giấy 10 tờ A4 đứng vững và đạt chiều cao tối đa là gì?',
    answer: '1) Mở rộng diện tích chân đế và tập trung khối lượng ở phần dưới để hạ thấp trọng tâm, đường thẳng đứng qua trọng tâm luôn rơi trong mặt chân đế. 2) Cuộn ống hoặc gấp nếp để tăng mô-men quán tính chống oằn.'
  },
  {
    code: 'M',
    subjectName: 'Toán học',
    question: 'Trong dự án Máy bắn đá mini, quỹ đạo vật ném xiên (bỏ qua sức cản không khí) có dạng đồ thị nào?',
    answer: 'Quỹ đạo là một đường Parabol có bề lõm quay xuống: y = x·tan(α) − (g·x²) / (2·v₀²·cos²α). Trên cùng mặt phẳng ngang, tầm xa cực đại đạt được khi góc bắn α xấp xỉ 45°.'
  }
];

/* ---------- Biểu tượng SVG gọn nhẹ cho Huy hiệu ---------- */
const BADGE_SVGS = {
  eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  wrench: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 005.4-5.4l-2.6 2.6-2-2z"/></svg>',
  chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/></svg>',
  bulb: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 00-4 12.7c.6.6 1 1.4 1 2.3h6c0-.9.4-1.7 1-2.3A7 7 0 0012 2z"/></svg>',
  bolt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  star: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>'
};

function readToken(name, fallback) {
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
}

/* ---------- Vẽ biểu đồ vòng tròn tiến độ bằng HTML5 Canvas 2D ---------- */
const STEM_TOKEN_VARS = {
  S: '--stem-s',
  T: '--stem-t',
  E: '--stem-e',
  M: '--stem-m'
};

const DEFAULT_SUBJECT_SEGMENTS = [
  { id: 'sub_s', code: 'S', name: 'Khoa học', color: '', count: 0 },
  { id: 'sub_t', code: 'T', name: 'Công nghệ', color: '', count: 0 },
  { id: 'sub_e', code: 'E', name: 'Kỹ thuật', color: '', count: 0 },
  { id: 'sub_m', code: 'M', name: 'Toán học', color: '', count: 0 }
];

function sanitizeCssColor(color) {
  const raw = String(color || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(raw) || /^(rgb|hsl)a?\([\d\s.,%+-]+\)$/.test(raw)) {
    return raw;
  }
  return '';
}

let latestChartMetrics = {
  percent: 0,
  completedCount: 0,
  totalCount: 0,
  subjectSegments: DEFAULT_SUBJECT_SEGMENTS
};

function drawProgressCanvas(metrics = latestChartMetrics) {
  latestChartMetrics = metrics;
  const canvas = document.getElementById('student-progress-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 280;
  if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const outerRadius = 104;
  const outerWidth = 20;
  const innerRadius = 76;
  const innerWidth = 8;

  const borderCol = readToken('--border-color', '#E5E3DC');
  const subtleCol = readToken('--bg-subtle', '#F2F1EC');
  const textMain = readToken('--text-main', '#18191B');
  const textMuted = readToken('--text-muted', '#5C6066');
  const primary = readToken('--primary', '#1D5BFF');
  const stemPalette = {
    S: readToken('--stem-s', '#10B981'),
    T: readToken('--stem-t', '#0EA5E9'),
    E: readToken('--stem-e', '#F97316'),
    M: readToken('--stem-m', '#8B5CF6')
  };

  // Vòng nền ngoài (tổng tiến độ)
  ctx.beginPath();
  ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = outerWidth;
  ctx.stroke();

  const startAngle = -Math.PI / 2;
  const pct = Math.max(0, Math.min(100, Number(metrics.percent) || 0));

  // Vòng ngoài: phân đoạn đóng góp của các phân môn (S-T-E-M & phân môn mở rộng) trong nhiệm vụ đã hoàn thành
  const segments =
    Array.isArray(metrics.subjectSegments) && metrics.subjectSegments.length
      ? metrics.subjectSegments
      : DEFAULT_SUBJECT_SEGMENTS.map((seg) => ({
          ...seg,
          count: Number((metrics.byCode && metrics.byCode[seg.code]) || 0)
        }));
  const sumCount = segments.reduce((acc, seg) => acc + (Number(seg.count) || 0), 0);

  if (pct > 0 && sumCount > 0) {
    const totalArc = (pct / 100) * Math.PI * 2;
    let cursor = startAngle;
    segments.forEach((seg) => {
      const count = Number(seg.count) || 0;
      if (count <= 0) return;
      const segAngle = (count / sumCount) * totalArc;
      const segColor = stemPalette[seg.code] || sanitizeCssColor(seg.color) || primary;
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, cursor, cursor + segAngle);
      ctx.strokeStyle = segColor;
      ctx.lineWidth = outerWidth;
      ctx.lineCap = 'butt';
      ctx.stroke();
      cursor += segAngle;
    });
  } else if (pct > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, startAngle, startAngle + (pct / 100) * Math.PI * 2);
    ctx.strokeStyle = primary;
    ctx.lineWidth = outerWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Vòng chỉ báo mảnh bên trong bằng màu chủ đạo Royal Blue
  ctx.beginPath();
  ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
  ctx.strokeStyle = subtleCol;
  ctx.lineWidth = innerWidth;
  ctx.stroke();

  if (pct > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, innerRadius, startAngle, startAngle + (pct / 100) * Math.PI * 2);
    ctx.strokeStyle = primary;
    ctx.lineWidth = innerWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Số % chính giữa bằng font JetBrains Mono
  ctx.fillStyle = textMain;
  ctx.font = '700 34px "JetBrains Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${pct}%`, cx, cy - 10);

  ctx.fillStyle = textMuted;
  ctx.font = '600 12px "Inter", system-ui, sans-serif';
  ctx.fillText(
    `${metrics.completedCount}/${metrics.totalCount} nhiệm vụ`,
    cx,
    cy + 18
  );
}

/* ---------- Chú thích màu phân môn dưới biểu đồ tiến độ ---------- */
function renderProgressLegend(subjectSegments) {
  const progressBody = document.querySelector('.st-progress-body');
  if (!progressBody) return;
  let legend = progressBody.querySelector('.st-progress-legend');
  if (!legend) {
    legend = document.createElement('div');
    legend.className = 'st-progress-legend';
    progressBody.appendChild(legend);
  }
  const items =
    Array.isArray(subjectSegments) && subjectSegments.length
      ? subjectSegments
      : DEFAULT_SUBJECT_SEGMENTS;
  legend.innerHTML = items
    .map((it) => {
      const tokenVar = STEM_TOKEN_VARS[it.code];
      const bg = tokenVar
        ? `var(${tokenVar})`
        : sanitizeCssColor(it.color) || 'var(--primary)';
      const title = escapeHTML(it.name || it.code);
      return `<span title="${title}"><i style="background:${bg}"></i>${escapeHTML(it.code)}: ${Number(it.count || 0)}</span>`;
    })
    .join('');
}

/* ---------- Điều khiển bộ thẻ Flashcard lật 3D ---------- */
function initFlashcards() {
  const cardEl = document.getElementById('flashcard');
  const counterEl = document.getElementById('flashcard-counter');
  const tagEl = document.getElementById('flashcard-subject');
  const questionEl = document.getElementById('flashcard-question');
  const answerEl = document.getElementById('flashcard-answer');
  const flipBtn = document.getElementById('flip-card-btn');
  const nextBtn = document.getElementById('next-card-btn');

  if (!cardEl || !questionEl || !answerEl) return;

  let currentIdx = 0;
  let flipped = false;

  const syncFlipState = (nextFlipped) => {
    flipped = Boolean(nextFlipped);
    cardEl.classList.toggle('is-flipped', flipped);
    cardEl.setAttribute('aria-pressed', String(flipped));
  };

  const renderCard = () => {
    const item = STEM_FLASHCARDS[currentIdx];
    syncFlipState(false);
    if (counterEl) {
      counterEl.textContent = `${currentIdx + 1} / ${STEM_FLASHCARDS.length}`;
    }
    if (tagEl) {
      tagEl.textContent = `${item.code} · ${item.subjectName}`;
      tagEl.setAttribute('data-code', item.code);
    }
    questionEl.textContent = item.question;
    answerEl.textContent = item.answer;
  };

  const toggleFlip = () => syncFlipState(!flipped);

  cardEl.addEventListener('click', toggleFlip);
  cardEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleFlip();
    }
  });

  if (flipBtn) {
    flipBtn.addEventListener('click', toggleFlip);
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      currentIdx = (currentIdx + 1) % STEM_FLASHCARDS.length;
      renderCard();
    });
  }

  renderCard();
}

/* ---------- Hiển thị danh sách Huy hiệu ---------- */
function renderBadgesList(badges, totalScore, solvedChallengesCount, completedTasksCount) {
  const listEl = document.getElementById('badges-list');
  if (!listEl) return;

  const activeBadges = badges.filter((b) => b.status === 'active');
  if (!activeBadges.length) {
    listEl.innerHTML = '';
    return;
  }

  listEl.innerHTML = activeBadges
    .map((badge) => {
      const reqPoints = Number(badge.pointsRequired) || 0;
      const earned = totalScore >= reqPoints && (completedTasksCount > 0 || solvedChallengesCount > 0 || reqPoints === 0);
      const remaining = Math.max(0, reqPoints - totalScore);
      const iconSvg = BADGE_SVGS[badge.icon] || BADGE_SVGS.bulb;

      return `
        <li class="st-badge-item ${earned ? 'is-earned' : 'is-locked'}">
          <div class="st-badge-head">
            <span class="st-badge-icon" aria-hidden="true">${iconSvg}</span>
            <span class="${earned ? 'badge-success' : 'badge-disabled'}">
              ${earned ? 'Đã mở khóa' : 'Đang phấn đấu'}
            </span>
          </div>
          <h3 class="st-badge-name">${escapeHTML(badge.name)}</h3>
          <p class="st-badge-criteria">${escapeHTML(badge.criteria)}</p>
          <div class="st-badge-meta">
            ${
              earned
                ? `Đã đạt mốc ${reqPoints} điểm`
                : `Cần ${reqPoints} điểm (thiếu ${remaining} điểm)`
            }
          </div>
        </li>`;
    })
    .join('');
}

/* ---------- Tải & tính toán dữ liệu Bảng điều khiển ---------- */
async function loadDashboardData() {
  if (!session) return;
  const userId = session.user.id;

  const stateContainer = document.getElementById('dashboard-state-container');
  const badgesListEl = document.getElementById('badges-list');
  const statProjectsEl = document.getElementById('stat-projects');
  const statTasksEl = document.getElementById('stat-tasks');
  const statChallengesEl = document.getElementById('stat-challenges');
  const statScoreEl = document.getElementById('stat-score');
  const captionEl = document.getElementById('progress-caption');

  if (badgesListEl) badgesListEl.innerHTML = '';
  if (stateContainer) {
    stateContainer.className = '';
    stateContainer.hidden = false;
    renderState(stateContainer, 'loading', {
      title: 'Đang tải dữ liệu bảng điều khiển…',
      message: 'Đang tổng hợp dự án, nhiệm vụ, thử thách và huy hiệu của bạn.'
    });
  }

  // Bổ sung getById để đồng bộ tên và trạng thái tài khoản học sinh mới nhất
  try {
    const freshUser = await getById('users', userId);
    if (freshUser && freshUser.status !== 'active') {
      if (stateContainer) {
        stateContainer.hidden = false;
        renderState(stateContainer, 'error', {
          title: 'Tài khoản không còn hoạt động',
          message: 'Tài khoản của bạn đã bị khóa hoặc lưu trữ. Vui lòng đăng nhập lại.'
        });
      }
      return;
    }
  } catch {
    /* Nếu bật forceError thì khối Promise.all bên dưới sẽ xử lý thống nhất */
  }

  try {
    const [projects, tasks, challenges, submissions, scores, badges, subjects] = await Promise.all([
      getAll('projects'),
      getAll('tasks'),
      getAll('challenges'),
      getAll('submissions'),
      getAll('scores'),
      getAll('badges'),
      getAll('subjects')
    ]);

    const activeProjectIds = new Set(
      projects.filter((p) => p.status !== 'archived' && p.status !== 'pending').map((p) => p.id)
    );

    const myTasks = tasks.filter(
      (t) => t.assignedTo === userId && activeProjectIds.has(t.projectId)
    );
    const myCompletedTasks = myTasks.filter((t) => t.status === 'completed');

    const mySubmissions = submissions.filter((s) => s.studentId === userId);
    const myScores = scores.filter((sc) => sc.studentId === userId);

    // 1. Số dự án đang tham gia (có task được giao hoặc có bài nộp dự án, không tính dự án archived)
    const joinedProjectIds = new Set();
    myTasks.forEach((t) => joinedProjectIds.add(t.projectId));
    mySubmissions
      .filter((s) => s.type === 'project' && activeProjectIds.has(s.targetId))
      .forEach((s) => joinedProjectIds.add(s.targetId));

    // 2. Số thử thách khác nhau học sinh đã giải/nộp bài (không bị từ chối)
    const validChallengeIds = new Set(challenges.map((c) => c.id));
    const solvedChallengeIds = new Set(
      mySubmissions
        .filter((s) => s.type === 'challenge' && s.status !== 'rejected' && validChallengeIds.has(s.targetId))
        .map((s) => s.targetId)
    );

    // 3. Tổng điểm tích lũy
    const totalScore = myScores.reduce((sum, sc) => sum + (Number(sc.score) || 0), 0);

    // Cập nhật 4 ô KPI
    if (statProjectsEl) statProjectsEl.textContent = String(joinedProjectIds.size);
    if (statTasksEl) statTasksEl.textContent = `${myCompletedTasks.length} / ${myTasks.length}`;
    if (statChallengesEl) statChallengesEl.textContent = String(solvedChallengeIds.size);
    if (statScoreEl) statScoreEl.textContent = String(totalScore);

    // Tính % tiến độ & phân bổ hoàn thành theo danh sách phân môn động (S-T-E-M + phân môn mở rộng)
    const totalCount = myTasks.length;
    const completedCount = myCompletedTasks.length;
    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const completedBySubjectId = new Map();
    myCompletedTasks.forEach((t) => {
      if (!t.subjectId) return;
      completedBySubjectId.set(t.subjectId, (completedBySubjectId.get(t.subjectId) || 0) + 1);
    });

    const visibleSubjects = subjects.filter(
      (s) => s.status !== 'disabled' || (completedBySubjectId.get(s.id) || 0) > 0
    );
    const subjectSegments = visibleSubjects.length
      ? visibleSubjects.map((s) => ({
          id: s.id,
          code: s.code || s.id,
          name: s.name || s.code || s.id,
          color: s.color || '',
          count: completedBySubjectId.get(s.id) || 0
        }))
      : DEFAULT_SUBJECT_SEGMENTS;

    drawProgressCanvas({ percent, completedCount, totalCount, subjectSegments });
    renderProgressLegend(subjectSegments);

    if (captionEl) {
      captionEl.textContent = totalCount > 0
        ? `Bạn đã hoàn thành ${completedCount}/${totalCount} nhiệm vụ được giao (${percent}%).`
        : 'Chưa có nhiệm vụ dự án nào được phân công cho tài khoản này.';
    }

    // Kiểm tra trạng thái rỗng (khi bật forceEmpty hoặc tài khoản mới chưa có hoạt động/huy hiệu)
    const isCompletelyEmpty =
      projects.length === 0 &&
      tasks.length === 0 &&
      submissions.length === 0 &&
      badges.length === 0;

    if (isCompletelyEmpty) {
      if (stateContainer) {
        stateContainer.hidden = false;
        renderState(stateContainer, 'empty', {
          title: 'Chưa có dữ liệu học tập',
          message: 'Hiện chưa có dự án, nhiệm vụ hoặc huy hiệu nào để hiển thị.'
        });
      }
      return;
    }

    renderBadgesList(badges, totalScore, solvedChallengeIds.size, completedCount);

    const activeBadges = badges.filter((b) => b.status === 'active');
    if (!activeBadges.length && stateContainer) {
      stateContainer.hidden = false;
      renderState(stateContainer, 'empty', {
        title: 'Chưa có huy hiệu hoạt động',
        message: 'Quản trị viên chưa kích hoạt danh mục huy hiệu cho học kỳ này.'
      });
    } else if (stateContainer) {
      stateContainer.innerHTML = '';
      stateContainer.hidden = true;
    }
  } catch (error) {
    drawProgressCanvas({
      percent: 0,
      completedCount: 0,
      totalCount: 0,
      subjectSegments: DEFAULT_SUBJECT_SEGMENTS
    });
    if (stateContainer) {
      stateContainer.hidden = false;
      renderState(stateContainer, 'error', {
        title: 'Không thể tải dữ liệu Bảng điều khiển',
        message: error && error.message ? error.message : 'Đã xảy ra lỗi kết nối dữ liệu.',
        actionText: 'Thử lại',
        onAction: () => loadDashboardData()
      });
    }
  }
}

if (session) {
  initFlashcards();
  loadDashboardData();
  document.addEventListener('themechange', () => drawProgressCanvas());
}
