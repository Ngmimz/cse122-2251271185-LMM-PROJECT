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
  showToast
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
      logoutBtn.addEventListener('click', () => logout());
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

  let pointer = { x: -999, y: -999, active: false };

  function draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(320, Math.round(rect.width || 640));
    const cssHeight = Math.round(cssWidth * (420 / 640));

    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bgSurface = readToken('--bg-surface', '#FFFFFF');
    const borderCol = readToken('--border-color', '#E5E3DC');
    const textMain = readToken('--text-main', '#18191B');
    const textMuted = readToken('--text-muted', '#5C6066');
    const primary = readToken('--primary', '#1D5BFF');
    const stemColors = [
      readToken('--stem-s', '#10B981'),
      readToken('--stem-t', '#0EA5E9'),
      readToken('--stem-e', '#F97316'),
      readToken('--stem-m', '#8B5CF6')
    ];

    // Nền bản vẽ kỹ thuật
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

    // Đường chân trời & nhãn tọa độ kỹ thuật
    const baseLineY = cssHeight - 34;
    ctx.strokeStyle = borderCol;
    ctx.beginPath();
    ctx.moveTo(18, baseLineY + 0.5);
    ctx.lineTo(cssWidth - 18, baseLineY + 0.5);
    ctx.stroke();

    // Hàm địa hình 2 đỉnh núi tri thức STEM (Gaussian kép + gợn sóng nhẹ)
    const ridgeHeightAt = (u, layerIndex) => {
      const p1 = Math.exp(-Math.pow((u - 0.34) / 0.17, 2)) * 0.62;
      const p2 = Math.exp(-Math.pow((u - 0.67) / 0.19, 2)) * 0.76;
      const p3 = Math.exp(-Math.pow((u - 0.5) / 0.12, 2)) * 0.28;
      const wave = Math.sin(u * Math.PI * 5 + layerIndex * 0.9) * 0.03;
      const scale = 1 - layerIndex * 0.14;
      return Math.max(0.05, (Math.max(p1, p2) + p3 * 0.45 + wave) * scale);
    };

    // Ma trận điểm ảnh Halftone
    const cell = Math.max(9, Math.round(cssWidth / 54));
    const padX = 22;
    const usableH = baseLineY - 42;

    for (let x = padX; x <= cssWidth - padX; x += cell) {
      const u = (x - padX) / Math.max(1, cssWidth - padX * 2);
      const hMain = ridgeHeightAt(u, 0);
      const hMid = ridgeHeightAt(u, 1);
      const hFront = ridgeHeightAt(u, 2);

      const topYMain = baseLineY - hMain * usableH;
      const topYMid = baseLineY - hMid * usableH;
      const topYFront = baseLineY - hFront * usableH;

      for (let y = baseLineY - cell * 0.5; y >= topYMain; y -= cell) {
        // Khoảng cách từ điểm hiện tại tới đỉnh núi để tính kích thước hạt halftone
        const depthRatio = Math.min(1, Math.max(0.15, (y - topYMain) / Math.max(1, baseLineY - topYMain)));
        let dotSize = Math.max(2, Math.round(cell * (0.28 + depthRatio * 0.44)));

        // Hiệu ứng tương tác nhẹ khi di chuột qua ma trận
        if (pointer.active) {
          const dist = Math.hypot(x - pointer.x, y - pointer.y);
          if (dist < 84) {
            const boost = (1 - dist / 84) * 2.4;
            dotSize = Math.min(cell - 1, Math.round(dotSize + boost));
          }
        }

        // Phân tầng 4 sắc độ: Đỉnh S-T-E-M / sườn Xanh Royal / thân Đen than / chân núi Muted
        if (y < topYMain + cell * 1.4) {
          const bandIdx = Math.min(3, Math.floor(u * 4));
          ctx.fillStyle = stemColors[bandIdx];
        } else if (y < topYMid) {
          ctx.fillStyle = primary;
        } else if (y < topYFront) {
          ctx.fillStyle = textMain;
        } else {
          ctx.fillStyle = textMuted;
        }

        const half = dotSize / 2;
        ctx.fillRect(Math.round(x - half), Math.round(y - half), dotSize, dotSize);
      }
    }

    // 4 cọc tiêu đánh dấu 4 đỉnh phân môn S - T - E - M trên đồ họa
    const markers = [
      { code: 'S', u: 0.2, color: stemColors[0] },
      { code: 'T', u: 0.36, color: stemColors[1] },
      { code: 'E', u: 0.65, color: stemColors[2] },
      { code: 'M', u: 0.82, color: stemColors[3] }
    ];

    ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    markers.forEach((mk) => {
      const mx = Math.round(padX + mk.u * (cssWidth - padX * 2));
      const my = Math.round(baseLineY - ridgeHeightAt(mk.u, 0) * usableH - 18);

      ctx.strokeStyle = mk.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx + 0.5, my + 10);
      ctx.lineTo(mx + 0.5, my + 22);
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
    ctx.fillText('STEM · HALFTONE MATRIX // S-T-E-M', 20, 18);
    ctx.textAlign = 'right';
    ctx.fillText('GRID 1PX · 1440', cssWidth - 20, cssHeight - 14);
  }

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      active: true
    };
    window.requestAnimationFrame(draw);
  });

  canvas.addEventListener('mouseleave', () => {
    pointer.active = false;
    window.requestAnimationFrame(draw);
  });

  window.addEventListener('resize', () => window.requestAnimationFrame(draw));
  document.addEventListener('themechange', () => window.requestAnimationFrame(draw));

  draw();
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
