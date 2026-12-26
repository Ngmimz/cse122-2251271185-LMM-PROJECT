/* =====================================================================
   StemQuest — js/modules/auth.js (SV1)
   1. Trang chủ (index.html): Đồng bộ header theo phiên, thanh DEMO,
      nút đổi giao diện Sáng/Tối & vẽ Canvas núi ma trận điểm ảnh Halftone.
   2. Trang Đăng nhập (pages/login.html): Điền nhanh tài khoản demo,
      kiểm tra hợp lệ Username/Email + Mật khẩu, xác thực qua api.js.
   ===================================================================== */
import { getAll } from '../api.js';
import {
  initApp,
  getCurrentUser,
  setCurrentUser,
  logout,
  getTheme,
  setTheme,
  pageUrl,
  ROLE_HOME,
  ROLE_LABELS,
  ICONS,
  escapeHTML,
  isValidEmail,
  setFieldError,
  showToast,
  confirmDialog
} from '../main.js';

/* ---------- Tiện ích đọc biến màu CSS hiện hành ---------- */
function readToken(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/* ---------- Kiểm tra đường dẫn redirect nội bộ an toàn ---------- */
function safeRedirectTarget(rawRedirect, fallbackRole) {
  const defaultHref = pageUrl(ROLE_HOME[fallbackRole] || 'student-dashboard');
  if (!rawRedirect) return defaultHref;
  const trimmed = String(rawRedirect).trim();
  if (!trimmed || trimmed.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return defaultHref;
  }
  try {
    const resolved = new URL(trimmed, window.location.origin);
    if (resolved.origin !== window.location.origin) return defaultHref;
    if (resolved.pathname.endsWith('/login.html') || resolved.pathname.endsWith('/403.html')) {
      return defaultHref;
    }
    // Trang của vai trò khác thì về Dashboard của mình, tránh rơi vào 403
    const page = resolved.pathname.split('/').pop();
    const owner = (/^(student|teacher|admin)-/.exec(page) || [])[1];
    const allowed = !owner || owner === fallbackRole || (owner === 'teacher' && fallbackRole === 'admin');
    if (!allowed || (page === 'notifications.html' && fallbackRole === 'guest')) return defaultHref;
    return resolved.pathname + resolved.search + resolved.hash;
  } catch {
    return defaultHref;
  }
}

/* =====================================================================
   PHẦN 1 — TRANG CHỦ (index.html): Header phiên & Canvas Núi Halftone
   ===================================================================== */
function syncLandingHeader() {
  const navList = document.querySelector('.st-nav-list');
  if (!navList) return;

  const user = getCurrentUser();
  const isDark = getTheme() === 'dark';

  // Nút chuyển giao diện Sáng/Tối ngay trên thanh điều hướng trang chủ
  const themeBtnHTML = `
    <li>
      <button type="button" class="icon-btn" id="landing-theme-toggle"
        aria-label="${isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}">
        ${isDark ? ICONS.sun : ICONS.moon}
      </button>
    </li>`;

  if (user) {
    const dashboardHref = pageUrl(ROLE_HOME[user.role] || 'student-dashboard');
    const roleLabel = ROLE_LABELS[user.role] || user.role;
    navList.innerHTML = `
      <li><a class="btn btn-ghost" href="${pageUrl('visitor-stem-overview')}">Giới thiệu STEM</a></li>
      ${themeBtnHTML}
      <li>
        <a class="btn btn-primary" href="${dashboardHref}">
          ${escapeHTML(user.fullName)} · ${escapeHTML(roleLabel)}
        </a>
      </li>
      <li><button type="button" class="btn btn-secondary" id="landing-logout-btn">Đăng xuất</button></li>`;

    const logoutBtn = document.getElementById('landing-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        const ok = await confirmDialog('Bạn có chắc muốn đăng xuất khỏi StemQuest?', { confirmText: 'Đăng xuất' });
        if (ok) logout();
      });
    }

    // Cập nhật nút CTA chính ở khu vực Hero theo vai trò đang đăng nhập
    const primaryCta = document.querySelector('.st-hero-actions .btn-primary');
    if (primaryCta) {
      primaryCta.href = dashboardHref;
      primaryCta.textContent = `Vào không gian ${roleLabel}`;
    }
  } else {
    navList.innerHTML = `
      <li><a class="btn btn-ghost" href="${pageUrl('visitor-stem-overview')}">Giới thiệu STEM</a></li>
      ${themeBtnHTML}
      <li><a class="btn btn-secondary" href="${pageUrl('login')}">Đăng nhập</a></li>
      <li><a class="btn btn-primary" href="${pageUrl('register')}">Đăng ký</a></li>`;
  }

  const themeToggle = document.getElementById('landing-theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = getTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
      syncLandingHeader();
    });
  }
}

function initHeroHalftoneCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const warpBtn = document.getElementById('hero-warp-btn');
  const heroVisual = canvas.closest('.st-hero-visual');
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  const STAR_COUNT = 144;
  const INCURSION_START = 1.4;
  const SHATTER_AT = 2.9;
  const SHATTER_DURATION = 1.45;
  const REASSEMBLE_DURATION = 1.1;

  const stars = Array.from({ length: STAR_COUNT }, () => ({
    x: (Math.random() - 0.5) * 2,
    y: (Math.random() - 0.5) * 2,
    z: Math.random() * 0.95 + 0.05,
    prevZ: 1,
    colorIdx: Math.floor(Math.random() * 5)
  }));

  const rifts = Array.from({ length: 8 }, (_, idx) => {
    const baseAngle = (idx / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const segs = [];
    for (let s = 1; s <= 5; s += 1) {
      segs.push({
        distFrac: s / 5,
        angleOffset: (Math.random() - 0.5) * 0.24
      });
    }
    return {
      angle: baseAngle,
      color: idx % 2 === 0 ? '#FF2A6D' : '#00F0FF',
      segs
    };
  });

  let pointer = { x: -999, y: -999, active: false };
  let isWarping = false;
  let warpSpeed = 1.0;
  let mode = 'normal'; // 'normal' | 'shattered' | 'reassembling'
  let holdDuration = 0;
  let incursion = 0;
  let modeTimer = 0;
  let flashAlpha = 0;
  let shockwaveRadius = 0;
  let incursionPulse = 0;
  let pixelShards = [];
  let glassShards = [];
  let latestPixels = [];
  let latestCanvasSize = { w: 640, h: 420 };
  let rafId = 0;
  let lastTime = 0;
  let isOnScreen = true;
  let lastLabel = '';

  const glyphs = [
    {
      code: 'S',
      colorIdx: 0,
      rows: [
        '.#######.',
        '#########',
        '##.....##',
        '##.......',
        '##.......',
        '.#######.',
        '.#######.',
        '.......##',
        '.......##',
        '.......##',
        '##.....##',
        '#########',
        '.#######.'
      ]
    },
    {
      code: 'T',
      colorIdx: 1,
      rows: [
        '#########',
        '#########',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...'
      ]
    },
    {
      code: 'E',
      colorIdx: 2,
      rows: [
        '#########',
        '#########',
        '##.......',
        '##.......',
        '##.......',
        '#######..',
        '#######..',
        '##.......',
        '##.......',
        '##.......',
        '##.......',
        '#########',
        '#########'
      ]
    },
    {
      code: 'M',
      colorIdx: 3,
      rows: [
        '##.......##',
        '###.....###',
        '####...####',
        '##.##.##.##',
        '##..###..##',
        '##...#...##',
        '##.......##',
        '##.......##',
        '##.......##',
        '##.......##',
        '##.......##',
        '##.......##',
        '##.......##'
      ]
    }
  ];

  function updateWarpLabel() {
    if (!warpBtn) return;
    let text = `Giữ để tăng tốc · x${warpSpeed.toFixed(1)}`;
    const isIncursionState = mode === 'normal' && incursion > 0.04;
    const isShatteredState = mode === 'shattered' || mode === 'reassembling';

    if (mode === 'shattered') {
      text = '✦ REALITY SHATTERED!';
    } else if (mode === 'reassembling') {
      text = '↺ Đang tái cấu trúc…';
    } else if (isIncursionState) {
      const remain = Math.max(0.1, SHATTER_AT - holdDuration);
      text = `⚠ INCURSION · Vỡ sau ${remain.toFixed(1)}s`;
    }

    if (text !== lastLabel) {
      warpBtn.textContent = text;
      lastLabel = text;
    }

    warpBtn.classList.toggle('is-warping', mode === 'normal' && !isIncursionState && (isWarping || warpSpeed > 2.0));
    warpBtn.classList.toggle('is-incursion', isIncursionState);
    warpBtn.classList.toggle('is-shattered', isShatteredState);
    warpBtn.setAttribute('aria-pressed', String(isWarping || isShatteredState));

    if (heroVisual) {
      heroVisual.classList.toggle('is-incursion', isIncursionState);
      heroVisual.classList.toggle('is-shattered', isShatteredState);
    }
  }

  function resetStar(star) {
    star.x = (Math.random() - 0.5) * 2;
    star.y = (Math.random() - 0.5) * 2;
    star.z = 1;
    star.prevZ = 1;
    star.colorIdx = Math.floor(Math.random() * 5);
  }

  function triggerShatter() {
    mode = 'shattered';
    modeTimer = 0;
    flashAlpha = 0.92;
    shockwaveRadius = 12;
    incursion = 1;
    isWarping = false;

    const cx0 = latestCanvasSize.w / 2;
    const cy0 = latestCanvasSize.h / 2;

    pixelShards = latestPixels.map((px) => {
      const dx = px.x - cx0;
      const dy = px.y - cy0;
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7;
      const power = 140 + Math.random() * 340;
      return {
        homeX: px.x,
        homeY: px.y,
        x: px.x,
        y: px.y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - (40 + Math.random() * 90),
        size: px.size,
        rot: 0,
        vrot: (Math.random() - 0.5) * 14,
        color: px.color
      };
    });

    glassShards = Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const speed = 150 + Math.random() * 280;
      const r = 10 + Math.random() * 18;
      return {
        x: cx0 + (Math.random() - 0.5) * 90,
        y: cy0 + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        alpha: 0.85,
        color: i % 2 === 0 ? '#00F0FF' : '#FF2A6D',
        pts: [
          [0, -r],
          [r * 0.85, r * 0.3],
          [-r * 0.65, r * 0.75]
        ]
      };
    });
  }

  function drawFrame(stepStars, dt) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(260, Math.round(rect.width || 640));
    const isCompact = cssWidth < 380;
    const cssHeight = Math.round(rect.height || cssWidth * (isCompact ? 480 / 640 : 420 / 640));
    latestCanvasSize = { w: cssWidth, h: cssHeight };

    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const bgSurface = isDark ? '#070B14' : readToken('--bg-surface', '#FFFFFF');
    const borderCol = isDark ? 'rgba(91, 140, 255, 0.14)' : readToken('--border-color', '#E2E5EE');
    const textMain = readToken('--text-main', '#151821');
    const textMuted = readToken('--text-muted', '#586070');
    const primary = readToken('--primary', '#1D5BFF');
    const stemColors = [
      readToken('--stem-s', '#10B981'),
      readToken('--stem-t', '#0EA5E9'),
      readToken('--stem-e', '#F97316'),
      readToken('--stem-m', '#8B5CF6')
    ];

    // Nền không gian / bản vẽ sáng mịn
    ctx.fillStyle = bgSurface;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Rung khung nhẹ khi Incursion hoặc rung chấn lúc mới Shatter
    let shakeAmp = 0;
    if (mode === 'normal' && incursion > 0.02) {
      shakeAmp = incursion * 8;
    } else if (mode === 'shattered' && modeTimer < 0.35) {
      shakeAmp = (1 - modeTimer / 0.35) * 12;
    }

    ctx.save();
    if (shakeAmp > 0.1) {
      ctx.translate((Math.random() - 0.5) * 2 * shakeAmp, (Math.random() - 0.5) * 2 * shakeAmp);
    }

    // Lưới tọa độ mảnh
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    const gridStep = 28;
    ctx.beginPath();
    for (let x = gridStep; x < cssWidth; x += gridStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, cssHeight);
    }
    for (let y = gridStep; y < cssHeight; y += gridStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(cssWidth, y + 0.5);
    }
    ctx.stroke();

    const centerXCanvas = cssWidth / 2;
    const centerYCanvas = cssHeight / 2;

    // Quầng sáng va chạm hai cực trên nền khi Incursion
    if (mode === 'normal' && incursion > 0.02) {
      ctx.save();
      const gradL = ctx.createRadialGradient(
        centerXCanvas - 90,
        centerYCanvas,
        10,
        centerXCanvas - 90,
        centerYCanvas,
        cssWidth * 0.42
      );
      gradL.addColorStop(0, `rgba(255, 42, 109, ${(isDark ? 0.32 : 0.18) * incursion})`);
      gradL.addColorStop(1, 'rgba(255, 42, 109, 0)');
      ctx.fillStyle = gradL;
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      const gradR = ctx.createRadialGradient(
        centerXCanvas + 90,
        centerYCanvas,
        10,
        centerXCanvas + 90,
        centerYCanvas,
        cssWidth * 0.42
      );
      gradR.addColorStop(0, `rgba(0, 240, 255, ${(isDark ? 0.3 : 0.18) * incursion})`);
      gradR.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = gradR;
      ctx.fillRect(0, 0, cssWidth, cssHeight);
      ctx.restore();
    }

    // Trường sao Starfield Warp tỏa từ tâm
    const fov = Math.min(cssWidth, cssHeight) * 0.62;
    const speedNorm = Math.max(0, Math.min(1, (warpSpeed - 1) / 11));

    for (let i = 0; i < stars.length; i += 1) {
      const st = stars[i];
      st.prevZ = st.z;
      if (stepStars) {
        st.z -= 0.0028 * warpSpeed * stepStars;
        if (st.z <= 0.03) {
          resetStar(st);
          continue;
        }
      }
      const sx = centerXCanvas + (st.x / st.z) * fov;
      const sy = centerYCanvas + (st.y / st.z) * fov;
      if (sx < -20 || sx > cssWidth + 20 || sy < -20 || sy > cssHeight + 20) {
        if (stepStars) resetStar(st);
        continue;
      }

      const depthAlpha = Math.max(0.18, Math.min(0.92, 1 - st.z));
      let starColor = st.colorIdx < 4 ? stemColors[st.colorIdx] : primary;
      if (mode === 'normal' && incursion > 0.35) {
        starColor = i % 2 === 0 ? '#FF2A6D' : '#00F0FF';
      }

      if (warpSpeed > 1.6) {
        const tailZ = Math.min(1, st.prevZ + 0.014 * warpSpeed);
        const px = centerXCanvas + (st.x / tailZ) * fov;
        const py = centerYCanvas + (st.y / tailZ) * fov;
        ctx.save();
        ctx.globalAlpha = isDark ? depthAlpha * 0.9 : depthAlpha * 0.55;
        ctx.strokeStyle = starColor;
        ctx.lineWidth = Math.max(1, (1 - st.z) * (1.5 + speedNorm * 1.6));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.restore();
      } else {
        const radius = Math.max(0.8, (1 - st.z) * 2.1);
        ctx.save();
        ctx.globalAlpha = isDark ? depthAlpha * 0.85 : depthAlpha * 0.42;
        ctx.fillStyle = starColor;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Vết nứt không-thời gian & 2 vòng sóng xung kích khi Incursion
    if (mode === 'normal' && incursion > 0.05) {
      const maxLen = Math.hypot(centerXCanvas, centerYCanvas) * (0.45 + incursion * 0.55);
      ctx.save();
      rifts.forEach((rift) => {
        ctx.beginPath();
        ctx.moveTo(centerXCanvas, centerYCanvas);
        rift.segs.forEach((seg) => {
          const r = maxLen * seg.distFrac;
          const a = rift.angle + seg.angleOffset * (0.6 + incursion * 0.6);
          ctx.lineTo(centerXCanvas + Math.cos(a) * r, centerYCanvas + Math.sin(a) * r);
        });
        ctx.strokeStyle = rift.color;
        ctx.globalAlpha = Math.min(0.85, incursion * 0.85);
        ctx.lineWidth = 1.2 + incursion * 1.4;
        ctx.shadowColor = rift.color;
        ctx.shadowBlur = 10 * incursion;
        ctx.stroke();
      });

      // 2 vòng sóng xung kích giãn nở liên tục
      for (let w = 0; w < 2; w += 1) {
        const phase = (incursionPulse + w * 0.5) % 1;
        const rad = 24 + phase * (cssWidth * 0.48);
        ctx.beginPath();
        ctx.arc(centerXCanvas, centerYCanvas, rad, 0, Math.PI * 2);
        ctx.strokeStyle = w === 0 ? '#FF2A6D' : '#00F0FF';
        ctx.globalAlpha = (1 - phase) * 0.65 * incursion;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Đường chân trời kỹ thuật (dành thêm khoảng trống cho nút Warp trên màn hình nhỏ)
    const baseLineY = cssHeight - (isCompact ? 44 : 34);
    ctx.strokeStyle = borderCol;
    ctx.beginPath();
    ctx.moveTo(18, baseLineY + 0.5);
    ctx.lineTo(cssWidth - 18, baseLineY + 0.5);
    ctx.stroke();

    const letterGapCols = 2;
    const totalRows = glyphs[0].rows.length;
    const totalCols = glyphs.reduce((sum, g, i) => sum + g.rows[0].length + (i > 0 ? letterGapCols : 0), 0);

    const padX = isCompact ? 14 : 24;
    const usableW = Math.max(210, cssWidth - padX * 2);
    const usableH = Math.max(96, baseLineY - (isCompact ? 58 : 78));
    const cell = Math.max(5, Math.min(Math.floor(usableW / totalCols), Math.floor(usableH / totalRows)));

    const matrixW = totalCols * cell;
    const matrixH = totalRows * cell;
    const startX = Math.round((cssWidth - matrixW) / 2);
    const startY = Math.round(baseLineY - matrixH - Math.max(12, Math.round((usableH - matrixH) * 0.28)));

    if (mode === 'normal') {
      let colOffset = 0;
      const markers = [];
      const pixelsThisFrame = [];
      const splitOffset = incursion > 0.04 ? 3 + incursion * 8 : 0;

      // Tính trước độ rung glitch lát cắt cho từng hàng khi Incursion
      const rowGlitch = Array.from({ length: totalRows }, () =>
        incursion > 0.15 && Math.random() < 0.25 * incursion
          ? (Math.random() - 0.5) * 2 * (6 + incursion * 14)
          : 0
      );

      glyphs.forEach((glyph) => {
        const glyphColor = stemColors[glyph.colorIdx];
        const glyphCols = glyph.rows[0].length;
        const centerX = Math.round(startX + (colOffset + glyphCols / 2) * cell);
        markers.push({
          code: glyph.code,
          color: glyphColor,
          x: centerX,
          topY: startY
        });

        for (let r = 0; r < totalRows; r += 1) {
          const line = glyph.rows[r];
          const depthRatio = r / Math.max(1, totalRows - 1);
          const gx = rowGlitch[r];

          for (let c = 0; c < glyphCols; c += 1) {
            if (line[c] !== '#') continue;

            const cx = startX + (colOffset + c + 0.5) * cell;
            const cy = startY + (r + 0.5) * cell;

            let dotSize = Math.max(3, Math.round(cell * (0.64 + depthRatio * 0.22)));
            if (pointer.active) {
              const dist = Math.hypot(cx - pointer.x, cy - pointer.y);
              if (dist < 84) {
                const boost = (1 - dist / 84) * 2.6;
                dotSize = Math.min(cell - 1, Math.round(dotSize + boost));
              }
            }

            let color = textMuted;
            let shadowColor = 'transparent';
            if (r < 3) {
              color = glyphColor;
              shadowColor = glyphColor;
            } else if (r < 6) {
              color = primary;
              shadowColor = primary;
            } else if (r < 10) {
              color = textMain;
              shadowColor = isDark ? primary : 'transparent';
            }

            pixelsThisFrame.push({ x: cx, y: cy, size: dotSize, color, shadowColor, gx });
          }
        }

        colOffset += glyphCols + letterGapCols;
      });
      latestPixels = pixelsThisFrame;

      // Chromatic Aberration (RGB Split) khi Incursion
      if (splitOffset > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.65, 0.22 + incursion * 0.45);
        ctx.fillStyle = '#FF2A6D';
        for (let i = 0; i < pixelsThisFrame.length; i += 1) {
          const p = pixelsThisFrame[i];
          const half = p.size / 2;
          ctx.fillRect(Math.round(p.x + p.gx - splitOffset - half), Math.round(p.y - half), p.size, p.size);
        }
        ctx.fillStyle = '#00F0FF';
        for (let i = 0; i < pixelsThisFrame.length; i += 1) {
          const p = pixelsThisFrame[i];
          const half = p.size / 2;
          ctx.fillRect(Math.round(p.x + p.gx + splitOffset - half), Math.round(p.y - half), p.size, p.size);
        }
        ctx.restore();
      }

      // Lớp chữ STEM chính kèm quầng sáng
      ctx.save();
      ctx.shadowBlur = isDark ? 8 + speedNorm * 14 : 3 + speedNorm * 8;
      for (let i = 0; i < pixelsThisFrame.length; i += 1) {
        const p = pixelsThisFrame[i];
        const half = p.size / 2;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.shadowColor;
        ctx.fillRect(Math.round(p.x + p.gx - half), Math.round(p.y - half), p.size, p.size);
      }
      ctx.restore();

      // 4 cọc tiêu đánh dấu 4 chữ S - T - E - M phía trên khối ma trận
      ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      markers.forEach((mk) => {
        const mx = mk.x;
        const my = Math.max(40, mk.topY - 24);

        ctx.strokeStyle = mk.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mx + 0.5, my + 10);
        ctx.lineTo(mx + 0.5, mk.topY - 3);
        ctx.stroke();

        ctx.fillStyle = bgSurface;
        ctx.fillRect(mx - 11, my - 9, 22, 18);
        ctx.strokeRect(mx - 11 + 0.5, my - 9 + 0.5, 21, 17);

        ctx.fillStyle = mk.color;
        ctx.fillText(mk.code, mx, my + 0.5);
      });
    } else {
      // Vẽ mảnh vỡ pixelShards (đang nổ văng hoặc đang hút ghép tái cấu trúc)
      const stepFactor = Math.max(0.2, stepStars || 1);
      const pull = 1 - Math.pow(0.86, stepFactor);
      const rotDecay = Math.pow(0.82, stepFactor);

      for (let i = 0; i < pixelShards.length; i += 1) {
        const s = pixelShards[i];
        if (mode === 'shattered' && dt > 0) {
          s.vy += 170 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;
        } else if (mode === 'reassembling' && stepStars) {
          s.x += (s.homeX - s.x) * pull;
          s.y += (s.homeY - s.y) * pull;
          s.rot *= rotDecay;
        }

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        if (isDark) {
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 8;
        }
        const half = s.size / 2;
        ctx.fillRect(-half, -half, s.size, s.size);
        ctx.restore();
      }

      // Mảnh đa giác kính không gian bay tỏa & mờ dần
      if (mode === 'shattered') {
        for (let i = 0; i < glassShards.length; i += 1) {
          const g = glassShards[i];
          if (dt > 0) {
            g.vy += 120 * dt;
            g.x += g.vx * dt;
            g.y += g.vy * dt;
            g.rot += g.vrot * dt;
            g.alpha = Math.max(0, g.alpha - dt * 0.65);
          }
          if (g.alpha <= 0.02) continue;
          ctx.save();
          ctx.translate(g.x, g.y);
          ctx.rotate(g.rot);
          ctx.globalAlpha = g.alpha;
          ctx.fillStyle = g.color;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(g.pts[0][0], g.pts[0][1]);
          ctx.lineTo(g.pts[1][0], g.pts[1][1]);
          ctx.lineTo(g.pts[2][0], g.pts[2][1]);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Vòng sóng xung kích cực đại #00F0FF
        if (shockwaveRadius < cssWidth * 0.9) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(centerXCanvas, centerYCanvas, shockwaveRadius, 0, Math.PI * 2);
          ctx.strokeStyle = '#00F0FF';
          ctx.globalAlpha = Math.max(0, 1 - shockwaveRadius / (cssWidth * 0.9));
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#00F0FF';
          ctx.shadowBlur = 16;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    ctx.restore(); // kết thúc micro camera shake

    // Lóe chớp trắng lúc vỡ
    if (flashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, cssWidth, cssHeight);
      ctx.restore();
    }

    // Chú thích góc kỹ thuật (đều nằm bên trái để không bị nút #hero-warp-btn góc dưới-phải che)
    let hudTop = `STEM · STARFIELD WARP // x${warpSpeed.toFixed(1)}`;
    let hudBottom = isWarping ? 'WARP DRIVE ACTIVE' : 'CRUISE · S-T-E-M';
    let hudColor = textMuted;

    if (mode === 'shattered') {
      hudTop = '✦ REALITY SHATTERED // BREACH';
      hudBottom = 'MATRIX FRAGMENTED';
      hudColor = '#00F0FF';
    } else if (mode === 'reassembling') {
      hudTop = '↺ REASSEMBLING MATRIX…';
      hudBottom = 'RESTORING S-T-E-M';
      hudColor = primary;
    } else if (incursion > 0.04) {
      hudTop = '⚠ MULTIVERSE INCURSION';
      hudBottom = 'OVERLOAD CRITICAL';
      hudColor = '#FF2A6D';
    }

    ctx.fillStyle = hudColor;
    ctx.font = `600 ${isCompact ? 8.5 : 10}px "JetBrains Mono", Consolas, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(hudTop, isCompact ? 12 : 20, 18);
    ctx.fillText(hudBottom, isCompact ? 12 : 20, cssHeight - 14);
  }

  function tick(now) {
    const prefersReduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
    const step = dt * 60;
    lastTime = now;

    if (mode === 'normal') {
      if (isWarping) {
        holdDuration += dt;
        if (holdDuration >= SHATTER_AT) {
          triggerShatter();
        }
      } else {
        holdDuration = Math.max(0, holdDuration - dt * 2.2);
      }

      if (mode === 'normal') {
        const targetIncursion =
          holdDuration > INCURSION_START
            ? Math.min(1, (holdDuration - INCURSION_START) / (SHATTER_AT - INCURSION_START))
            : 0;
        incursion += (targetIncursion - incursion) * (1 - Math.pow(0.85, step));
        if (incursion < 0.01 && targetIncursion === 0) incursion = 0;

        if (incursion > 0.02) {
          incursionPulse = (incursionPulse + dt * (1.2 + incursion * 1.4)) % 1;
        }

        const targetSpeed = !isWarping
          ? 1.0
          : holdDuration > INCURSION_START
            ? 24.0
            : 12.0;
        warpSpeed += (targetSpeed - warpSpeed) * (1 - Math.pow(0.92, step));
        if (!isWarping && Math.abs(warpSpeed - 1.0) < 0.03) {
          warpSpeed = 1.0;
        }
      }
    } else if (mode === 'shattered') {
      modeTimer += dt;
      flashAlpha = Math.max(0, flashAlpha - dt * 2.6);
      shockwaveRadius += dt * 780;
      warpSpeed += (2.5 - warpSpeed) * (1 - Math.pow(0.92, step));
      if (modeTimer >= SHATTER_DURATION) {
        mode = 'reassembling';
        modeTimer = 0;
      }
    } else if (mode === 'reassembling') {
      modeTimer += dt;
      warpSpeed += (1.0 - warpSpeed) * (1 - Math.pow(0.9, step));
      if (modeTimer >= REASSEMBLE_DURATION) {
        mode = 'normal';
        modeTimer = 0;
        holdDuration = 0;
        incursion = 0;
        warpSpeed = 1.0;
        flashAlpha = 0;
        pixelShards = [];
        glassShards = [];
      }
    }

    updateWarpLabel();
    drawFrame(prefersReduced ? 0 : step, prefersReduced ? 0 : dt);

    if (!prefersReduced && !document.hidden && isOnScreen) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function startLoop() {
    if (rafId) return;
    const prefersReduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    if (prefersReduced) {
      warpSpeed = 1.0;
      mode = 'normal';
      holdDuration = 0;
      incursion = 0;
      updateWarpLabel();
      drawFrame(0, 0);
      return;
    }
    lastTime = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function setWarp(active) {
    if (mode !== 'normal' && active) return;
    isWarping = active;
    if (reducedMotionQuery && reducedMotionQuery.matches) {
      warpSpeed = active ? 12.0 : 1.0;
      updateWarpLabel();
      drawFrame(0, 0);
      return;
    }
    startLoop();
  }

  if (warpBtn) {
    warpBtn.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return; // chỉ nhận chuột trái và ngón tay
      event.preventDefault();
      setWarp(true);
    });
    warpBtn.addEventListener('contextmenu', (event) => event.preventDefault()); // giữ lâu trên điện thoại không bật menu
    const releaseWarp = () => setWarp(false);
    warpBtn.addEventListener('pointerup', releaseWarp);
    warpBtn.addEventListener('pointerleave', releaseWarp);
    warpBtn.addEventListener('pointercancel', releaseWarp);
    warpBtn.addEventListener('blur', releaseWarp);
    warpBtn.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) setWarp(true);
      }
    });
    warpBtn.addEventListener('keyup', (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        setWarp(false);
      }
    });
  }

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      active: true
    };
    if (!rafId) drawFrame(0, 0);
  });

  canvas.addEventListener('mouseleave', () => {
    pointer.active = false;
    if (!rafId) drawFrame(0, 0);
  });

  window.addEventListener('resize', () => {
    if (!rafId) drawFrame(0, 0);
  });
  document.addEventListener('themechange', () => {
    if (!rafId) drawFrame(0, 0);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden) {
      startLoop();
    }
  });

  // Cuộn qua Hero thì nghỉ vẽ cho đỡ tốn pin, quay lại thì chạy tiếp
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      isOnScreen = entry.isIntersecting;
      if (isOnScreen) startLoop();
    }).observe(canvas);
  }

  startLoop();
}

/* =====================================================================
   PHẦN 2 — TRANG ĐĂNG NHẬP (pages/login.html)
   ===================================================================== */
function validateIdentifier(rawValue) {
  const value = String(rawValue || '').trim();
  if (!value) return 'Vui lòng nhập tên đăng nhập hoặc email.';
  if (value.includes('@')) {
    if (!isValidEmail(value)) return 'Định dạng email không hợp lệ (ví dụ: student01@stemquest.edu.vn).';
    return '';
  }
  if (/\s/.test(value)) return 'Tên đăng nhập không được chứa khoảng trắng.';
  if (value.length < 3) return 'Tên đăng nhập phải có ít nhất 3 ký tự.';
  return '';
}

function validatePassword(rawValue) {
  const value = String(rawValue || '');
  if (!value.trim()) return 'Vui lòng nhập mật khẩu.';
  if (value.length < 6) return 'Mật khẩu phải có tối thiểu 6 ký tự.';
  return '';
}

function initLoginPage(form) {
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const formErrorEl = document.getElementById('login-form-error');
  const submitBtn = document.getElementById('login-submit');

  const clearFormError = () => {
    if (formErrorEl) formErrorEl.textContent = '';
  };

  // Xóa lỗi ngay khi người dùng gõ lại
  if (usernameInput) {
    usernameInput.addEventListener('input', () => {
      setFieldError(usernameInput, '');
      clearFormError();
    });
  }
  if (passwordInput) {
    passwordInput.addEventListener('input', () => {
      setFieldError(passwordInput, '');
      clearFormError();
    });
  }

  // Gắn data-label cho bảng tài khoản demo để khớp bố cục xếp chồng trên Mobile
  const demoTable = document.getElementById('demo-accounts-table');
  if (demoTable) {
    const labels = ['Vai trò', 'Tài khoản', 'Mật khẩu', 'Thao tác'];
    demoTable.querySelectorAll('tbody tr').forEach((row) => {
      [...row.children].forEach((td, idx) => {
        if (labels[idx] && !td.hasAttribute('data-label')) {
          td.setAttribute('data-label', labels[idx]);
        }
      });
    });
  }

  // Nút "Điền nhanh" ở bảng tài khoản demo phục vụ test & quay OBS
  document.querySelectorAll('.auth-fill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const demoUser = btn.dataset.username || '';
      const demoPass = btn.dataset.password || '';
      if (usernameInput) {
        usernameInput.value = demoUser;
        setFieldError(usernameInput, '');
      }
      if (passwordInput) {
        passwordInput.value = demoPass;
        setFieldError(passwordInput, '');
      }
      clearFormError();
      showToast(`Đã điền nhanh tài khoản demo: ${demoUser}`, 'info');
      if (submitBtn) submitBtn.focus();
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormError();

    const identifier = usernameInput ? usernameInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    const idError = validateIdentifier(identifier);
    const pwError = validatePassword(password);

    setFieldError(usernameInput, idError);
    setFieldError(passwordInput, pwError);

    if (idError || pwError) {
      const firstInvalid = idError ? usernameInput : passwordInput;
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const originalBtnText = submitBtn ? submitBtn.textContent : 'Đăng nhập';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang kiểm tra…';
    }

    try {
      const users = await getAll('users');
      const needle = identifier.toLowerCase();
      const matched = users.find((u) => {
        const uname = String(u.username || '').toLowerCase();
        const mail = String(u.email || '').toLowerCase();
        return uname === needle || mail === needle;
      });

      if (!matched || String(matched.password) !== password) {
        const msg = 'Tên đăng nhập/email hoặc mật khẩu không chính xác.';
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      if (matched.status === 'disabled') {
        const msg = 'Tài khoản này đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên.';
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      if (matched.status === 'archived') {
        const msg = 'Tài khoản này đã được lưu trữ và không còn hoạt động.';
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      if (matched.status !== 'active') {
        const msg = `Tài khoản đang ở trạng thái "${matched.status}", không thể đăng nhập.`;
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      const safeUser = setCurrentUser(matched);
      showToast(`Xin chào ${safeUser.fullName}! Đăng nhập thành công.`, 'success');

      const params = new URLSearchParams(window.location.search);
      const targetUrl = safeRedirectTarget(params.get('redirect'), safeUser.role);
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 320);
    } catch (error) {
      const msg = error && error.message
        ? error.message
        : 'Không thể kết nối máy chủ xác thực. Vui lòng thử lại.';
      if (formErrorEl) formErrorEl.textContent = msg;
      showToast(msg, 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}

/* ---------- Khởi chạy theo trang ---------- */
function bootstrapAuthModule() {
  // initApp áp dụng theme/font-size và gắn thanh ● DEMO (không đụng header tĩnh vì không có .app-shell)
  initApp({ layout: 'public' });

  const heroCanvas = document.getElementById('hero-matrix-canvas');
  if (heroCanvas) {
    syncLandingHeader();
    initHeroHalftoneCanvas(heroCanvas);
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    initLoginPage(loginForm);
  }
}

bootstrapAuthModule();
