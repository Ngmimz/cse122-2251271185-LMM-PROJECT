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
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  const STAR_COUNT = 144;
  const stars = Array.from({ length: STAR_COUNT }, () => ({
    x: (Math.random() - 0.5) * 2,
    y: (Math.random() - 0.5) * 2,
    z: Math.random() * 0.95 + 0.05,
    prevZ: 1,
    colorIdx: Math.floor(Math.random() * 5)
  }));

  let pointer = { x: -999, y: -999, active: false };
  let isWarping = false;
  let warpSpeed = 1.0;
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
    const text = `Giữ để tăng tốc · x${warpSpeed.toFixed(1)}`;
    if (text !== lastLabel) {
      warpBtn.textContent = text;
      lastLabel = text;
    }
    warpBtn.classList.toggle('is-warping', isWarping || warpSpeed > 2.0);
    warpBtn.setAttribute('aria-pressed', String(isWarping));
  }

  function resetStar(star) {
    star.x = (Math.random() - 0.5) * 2;
    star.y = (Math.random() - 0.5) * 2;
    star.z = 1;
    star.prevZ = 1;
    star.colorIdx = Math.floor(Math.random() * 5);
  }

  function drawFrame(stepStars) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(320, Math.round(rect.width || 640));
    const cssHeight = Math.round(cssWidth * (420 / 640));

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

    // Trường sao Starfield Warp tỏa từ tâm
    const centerXCanvas = cssWidth / 2;
    const centerYCanvas = cssHeight / 2;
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
      const starColor = st.colorIdx < 4 ? stemColors[st.colorIdx] : primary;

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

    // Đường chân trời kỹ thuật
    const baseLineY = cssHeight - 34;
    ctx.strokeStyle = borderCol;
    ctx.beginPath();
    ctx.moveTo(18, baseLineY + 0.5);
    ctx.lineTo(cssWidth - 18, baseLineY + 0.5);
    ctx.stroke();

    const letterGapCols = 2;
    const totalRows = glyphs[0].rows.length;
    const totalCols = glyphs.reduce((sum, g, i) => sum + g.rows[0].length + (i > 0 ? letterGapCols : 0), 0);

    const padX = 24;
    const usableW = Math.max(240, cssWidth - padX * 2);
    const usableH = Math.max(120, baseLineY - 78);
    const cell = Math.max(6, Math.min(Math.floor(usableW / totalCols), Math.floor(usableH / totalRows)));

    const matrixW = totalCols * cell;
    const matrixH = totalRows * cell;
    const startX = Math.round((cssWidth - matrixW) / 2);
    const startY = Math.round(baseLineY - matrixH - Math.max(12, Math.round((usableH - matrixH) * 0.28)));

    let colOffset = 0;
    const markers = [];

    // Quầng sáng nhẹ sau chữ STEM (mạnh hơn khi đang Warp)
    ctx.save();
    ctx.shadowBlur = isDark ? 8 + speedNorm * 14 : 3 + speedNorm * 8;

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

          if (r < 3) {
            ctx.fillStyle = glyphColor;
            ctx.shadowColor = glyphColor;
          } else if (r < 6) {
            ctx.fillStyle = primary;
            ctx.shadowColor = primary;
          } else if (r < 10) {
            ctx.fillStyle = textMain;
            ctx.shadowColor = isDark ? primary : 'transparent';
          } else {
            ctx.fillStyle = textMuted;
            ctx.shadowColor = 'transparent';
          }

          const half = dotSize / 2;
          ctx.fillRect(Math.round(cx - half), Math.round(cy - half), dotSize, dotSize);
        }
      }

      colOffset += glyphCols + letterGapCols;
    });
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

    // Chú thích góc kỹ thuật
    ctx.fillStyle = textMuted;
    ctx.font = '600 10px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`STEM · STARFIELD WARP // x${warpSpeed.toFixed(1)}`, 20, 18);
    ctx.textAlign = 'right';
    ctx.fillText(isWarping ? 'WARP DRIVE ACTIVE' : 'CRUISE · S-T-E-M', cssWidth - 20, cssHeight - 14);
  }

  function tick(now) {
    const prefersReduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    // Số khung hình 60Hz đã trôi qua: màn hình 60Hz hay 165Hz sao đều bay cùng tốc độ
    const step = lastTime ? Math.min(6, (now - lastTime) / (1000 / 60)) : 1;
    lastTime = now;
    const targetSpeed = isWarping ? 12.0 : 1.0;
    warpSpeed += (targetSpeed - warpSpeed) * (1 - 0.92 ** step);
    if (!isWarping && Math.abs(warpSpeed - 1.0) < 0.03) {
      warpSpeed = 1.0;
    }
    updateWarpLabel();
    drawFrame(prefersReduced ? 0 : step);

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
      updateWarpLabel();
      drawFrame(false);
      return;
    }
    lastTime = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function setWarp(active) {
    isWarping = active;
    if (reducedMotionQuery && reducedMotionQuery.matches) {
      warpSpeed = active ? 12.0 : 1.0;
      updateWarpLabel();
      drawFrame(false);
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
        setWarp(true);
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
    if (!rafId) drawFrame(false);
  });

  canvas.addEventListener('mouseleave', () => {
    pointer.active = false;
    if (!rafId) drawFrame(false);
  });

  window.addEventListener('resize', () => {
    if (!rafId) drawFrame(false);
  });
  document.addEventListener('themechange', () => {
    if (!rafId) drawFrame(false);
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
